/**
 * 后端接口冒烟测试（建库后运行，一次性验证全部接口）
 * 用法：先 npm start 启动服务，再另开终端执行 node scripts/smoke.js
 * 说明：会写入一条测试工单/计算记录/反馈，并在结束后删掉可删的部分
 */
const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:3000';
const API = `${BASE}/api`;

let token = '';
const results = [];

async function call(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-token': token } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await res.json();
  return { status: res.status, ...payload };
}

async function step(name, fn) {
  try {
    const info = await fn();
    results.push({ name, ok: true, info: info || '' });
    console.log(`PASS  ${name}${info ? '  ' + info : ''}`);
  } catch (err) {
    results.push({ name, ok: false, info: err.message });
    console.log(`FAIL  ${name}  ${err.message}`);
  }
}

function expectOk(r, label) {
  if (r.code !== 0) throw new Error(`${label || ''} code=${r.code} msg=${r.msg}`);
  return r.data;
}

(async () => {
  await step('健康检查', async () => {
    const r = await call('GET', '/health');
    return expectOk(r).time;
  });

  await step('登录（开发模式）', async () => {
    const r = await call('POST', '/auth/login', { code: 'smoke-test-code' });
    const data = expectOk(r, '登录失败');
    token = data.token;
    return `openid=${data.openid}`;
  });

  await step('系统配置', async () => {
    const r = await call('GET', '/config/all');
    const data = expectOk(r);
    return `公告=${String(data.notice || '').slice(0, 12)}…`;
  });

  await step('故障码品牌聚合', async () => {
    const r = await call('GET', '/fault/brands');
    const data = expectOk(r);
    return `${data.length} 组品牌/类型`;
  });

  await step('故障码列表 + 关键词搜索', async () => {
    const all = expectOk(await call('GET', '/fault/list?page=1&pageSize=5'));
    const hit = expectOk(await call('GET', '/fault/list?keyword=E.OC1'));
    return `total=${all.total}，搜索命中=${hit.total}`;
  });

  await step('故障码详情', async () => {
    const list = expectOk(await call('GET', '/fault/list?page=1&pageSize=1'));
    if (!list.list.length) throw new Error('故障码表为空，无法测详情');
    const r = await call('GET', `/fault/${list.list[0].id}`);
    const data = expectOk(r);
    return `${data.brand} ${data.code}`;
  });

  await step('资料分类', async () => {
    const data = expectOk(await call('GET', '/doc/categories'));
    return `${data.length} 个分类`;
  });

  await step('资料列表 + 详情', async () => {
    const list = expectOk(await call('GET', '/doc/list?page=1&pageSize=1'));
    if (!list.list.length) throw new Error('资料表为空，无法测详情');
    const data = expectOk(await call('GET', `/doc/${list.list[0].id}`));
    return `${data.title}（collected=${data.collected}）`;
  });

  await step('电工工具箱分类', async () => {
    const data = expectOk(await call('GET', '/electric/categories'));
    if (!data.length) throw new Error('分类表为空，请先执行 sql/electric.sql');
    const zones = [1, 2, 0].map((z) => data.filter((c) => Number(c.zone) === z).length);
    return `${data.length} 个分类（彩卡 ${zones[0]} / 白卡 ${zones[1]} / 网格 ${zones[2]}）`;
  });

  await step('电工分类下的条目 + 详情', async () => {
    const cats = expectOk(await call('GET', '/electric/categories'));
    const withItems = cats.find((c) => Number(c.item_count) > 0);
    if (!withItems) throw new Error('没有带条目的分类');
    const list = expectOk(await call('GET', `/electric/items?category_id=${withItems.id}&page=1&pageSize=5`));
    if (!list.list.length) throw new Error('条目列表为空');
    const detail = expectOk(await call('GET', `/electric/item/${list.list[0].id}`));
    return `${withItems.name}：${list.total} 条，首条「${detail.title}」`;
  });

  await step('工控资料：分类 → 文档列表 → 详情', async () => {
    const mc = expectOk(await call('GET', '/material/categories'));
    if (!mc.length) throw new Error('资料分类表为空，请先执行 sql/material.sql');
    const withDoc = mc.find((c) => Number(c.doc_count) > 0) || mc[0];
    const list = expectOk(await call('GET', `/material/list?category_id=${withDoc.id}`));
    const doc = (list.looseDocs || [])[0] || (list.groups || []).map((g) => g.docs[0]).find(Boolean);
    if (!doc) throw new Error('该分类下暂无文档');
    const detail = expectOk(await call('GET', `/material/${doc.id}`));
    return `${withDoc.name}：${list.groups.length} 个分组，首条「${detail.title}」`;
  });

  await step('品牌资料：品牌 → 品类 → 型号 → 说明书', async () => {
    const brands = expectOk(await call('GET', '/brand/brands'));
    if (!brands.length) throw new Error('品牌表为空，请先执行 sql/brand.sql');
    const brand = brands[0];
    const cats = expectOk(await call('GET', `/brand/categories?brand_id=${brand.id}`));
    if (!cats.categories.length) throw new Error(`${brand.name_cn} 下没有品类`);
    const cat = cats.categories[0];
    const models = expectOk(await call('GET', `/brand/models?brand_id=${brand.id}&category=${encodeURIComponent(cat.category)}`));
    if (!models.list.length) throw new Error('型号列表为空');
    const manual = expectOk(await call('GET', `/brand/${models.list[0].id}`));
    return `${brand.name_cn} ${cat.category}：${models.list.length} 个型号，首条「${manual.model}」`;
  });

  let calcId = 0;
  await step('计算记录保存', async () => {
    const data = expectOk(
      await call('POST', '/calc', {
        type: '三相电工计算',
        content: '功率=15kW；电压=380V',
        result: '计算电流:29.79A'
      })
    );
    calcId = data.id;
    return `id=${calcId}`;
  });

  await step('计算记录列表', async () => {
    const data = expectOk(await call('GET', '/calc/list?page=1&pageSize=5'));
    return `total=${data.total}`;
  });

  await step('计算记录删除', async () => {
    expectOk(await call('DELETE', `/calc/${calcId}`));
    return `已删除 id=${calcId}`;
  });

  let faultId = 0;
  await step('收藏切换', async () => {
    const list = expectOk(await call('GET', '/fault/list?page=1&pageSize=1'));
    faultId = list.list[0].id;
    const on = expectOk(await call('POST', '/collect/toggle', { type: 'fault', target_id: faultId }));
    if (!on.collected) throw new Error('切换后应为已收藏');
    const off = expectOk(await call('POST', '/collect/toggle', { type: 'fault', target_id: faultId }));
    if (off.collected) throw new Error('再次切换应为取消收藏');
    return `target_id=${faultId} 正常切换`;
  });

  await step('收藏列表', async () => {
    const data = expectOk(await call('GET', '/collect/list?page=1&pageSize=5'));
    return `total=${data.total}`;
  });

  let ledgerId = 0;
  await step('新增工单', async () => {
    const data = expectOk(
      await call('POST', '/ledger', {
        project_name: '冒烟测试项目',
        address: '测试地址',
        device_name: '西门子 G120',
        fault_desc: '上电报 F0002',
        solve_method: '加装制动电阻',
        replace_part: '制动电阻 1 只'
      })
    );
    ledgerId = data.id;
    return `id=${ledgerId}`;
  });

  await step('修改工单', async () => {
    expectOk(await call('PUT', `/ledger/${ledgerId}`, { solve_method: '加装制动电阻并延长减速时间' }));
    const data = expectOk(await call('GET', `/ledger/${ledgerId}`));
    if (!String(data.solve_method).includes('延长减速时间')) throw new Error('修改未生效');
    return '修改已生效';
  });

  await step('工单列表', async () => {
    const data = expectOk(await call('GET', '/ledger/list?page=1&pageSize=5'));
    return `total=${data.total}`;
  });

  await step('导出 CSV', async () => {
    const data = expectOk(await call('GET', '/ledger/export'));
    const file = await fetch(data.url);
    if (!file.ok) throw new Error(`导出文件无法下载：${data.url}`);
    const text = await file.text();
    if (!text.includes('项目名称')) throw new Error('CSV 表头异常');
    return `${data.count} 条，${text.length} 字节，${data.url}`;
  });

  await step('删除工单', async () => {
    expectOk(await call('DELETE', `/ledger/${ledgerId}`));
    return `已删除 id=${ledgerId}`;
  });

  await step('提交反馈（限流容忍）', async () => {
    const r = await call('POST', '/feedback', { content: '冒烟测试反馈，可忽略' });
    if (r.code === 1 && /今天已提交/.test(r.msg || '')) return `已达当日上限：${r.msg}`;
    const data = expectOk(r, '反馈提交失败');
    return `id=${data.id}`;
  });

  await step('未登录鉴权拦截', async () => {
    const saved = token;
    token = '';
    const r = await call('GET', '/ledger/list');
    token = saved;
    if (r.code !== 401) throw new Error(`期望 401，实际 ${r.code}`);
    return '接口正确拦截';
  });

  await step('管理员登录 + 电工分类管理接口', async () => {
    const saved = token;
    const login = await call('POST', '/admin/login', { username: 'admin', password: 'admin123' });
    if (login.code !== 0) throw new Error(`管理员登录失败：${login.msg}`);
    token = login.data.token;
    try {
      const ecats = expectOk(await call('GET', '/admin/electric/category/list'));
      const items = expectOk(await call('GET', '/admin/electric/item/list?page=1&pageSize=1'));
      if (!ecats.length) throw new Error('后台分类列表为空');

      const mCats = expectOk(await call('GET', '/admin/material/category/list'));
      if (!mCats.length) throw new Error('资料分类后台列表为空');
      const targetCat = mCats[0];
      const savedDoc = expectOk(
        await call('POST', '/admin/material/doc', {
          category_id: targetCat.id,
          doc_type: 'doc',
          title: '冒烟自测文档',
          summary: '后台 CRUD 自测',
          content: '正文',
          sort: 1,
          status: 1
        })
      );
      const updDoc = expectOk(
        await call('PUT', `/admin/material/doc/${savedDoc.id}`, { summary: '已更新摘要' })
      );
      const rmDoc = await call('DELETE', `/admin/material/doc/${savedDoc.id}`);
      if (rmDoc.code !== 0) throw new Error(`资料删除失败：${rmDoc.msg}`);

      return `${ecats.length} 个电工分类、${items.total} 条条目；资料分类 ${mCats.length} 个，自测文档 id=${savedDoc.id} 增改删通过`;
    } finally {
      token = saved;
    }
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
})().catch((err) => {
  console.error('冒烟测试无法执行：', err.message);
  console.error('请确认后端已启动（npm start）且数据库已初始化（mysql -u root -p < sql/init.sql）');
  process.exit(1);
});
