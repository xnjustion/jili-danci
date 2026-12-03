/**
 * 收藏：新增、取消、切换、我的收藏、状态查询
 * type 只支持 doc（电工资料 / 工控资料文档）/ fault（故障码）
 */
const { query, queryOne, execute } = require('../config/db');
const { ok, fail } = require('../utils/response');
const { parsePaging, listResult } = require('../utils/paging');

// doc 类型允许同时指向电工资料与工控资料文档，按标题/分组回填展示
const DOC_TABLES = ['electric_doc', 'material_doc'];
const TABLES = { doc: 'electric_doc', fault: 'fault_code' };

function normalize(req) {
  const type = String(req.body.type || req.query.type || '').trim();
  const targetId = Number(req.body.target_id || req.query.target_id || 0);
  if (!TABLES[type]) return { error: '收藏类型只支持 doc / fault' };
  if (!Number.isInteger(targetId) || targetId <= 0) return { error: 'target_id 不合法' };
  return { type, targetId };
}

async function findCollectId(openid, type, targetId) {
  const row = await queryOne(
    'SELECT `id` FROM `user_collect` WHERE `openid` = ? AND `type` = ? AND `target_id` = ? LIMIT 1',
    [openid, type, targetId]
  );
  return row ? row.id : 0;
}

/** 校验收藏目标存在；doc 类型在电工资料与工控资料两张表里都查一遍 */
async function findTarget(type, targetId) {
  if (type === 'fault') {
    return queryOne('SELECT 1 AS ok FROM `fault_code` WHERE `id` = ?', [targetId]);
  }
  for (const t of DOC_TABLES) {
    const row = await queryOne(`SELECT 1 AS ok FROM \`${t}\` WHERE \`id\` = ?`, [targetId]);
    if (row) return row;
  }
  return null;
}

async function add(req, res) {
  const { error, type, targetId } = normalize(req);
  if (error) return fail(res, error);

  // 校验目标数据真实存在，避免收藏到已下架内容
  const target = await findTarget(type, targetId);
  if (!target) return fail(res, '要收藏的内容不存在', 404);

  if (await findCollectId(req.openid, type, targetId)) return ok(res, { collected: true }, '已收藏');
  await execute(
    'INSERT INTO `user_collect` (`openid`, `type`, `target_id`) VALUES (?, ?, ?)',
    [req.openid, type, targetId]
  );
  return ok(res, { collected: true }, '收藏成功');
}

async function remove(req, res) {
  const { error, type, targetId } = normalize(req);
  if (error) return fail(res, error);

  await execute(
    'DELETE FROM `user_collect` WHERE `openid` = ? AND `type` = ? AND `target_id` = ?',
    [req.openid, type, targetId]
  );
  return ok(res, { collected: false }, '已取消收藏');
}

/** 一键切换：前端只需一个“收藏/取消”按钮 */
async function toggle(req, res) {
  const { error, type, targetId } = normalize(req);
  if (error) return fail(res, error);

  const id = await findCollectId(req.openid, type, targetId);
  if (id) {
    await execute('DELETE FROM `user_collect` WHERE `id` = ?', [id]);
    return ok(res, { collected: false }, '已取消收藏');
  }

  const target = await findTarget(type, targetId);
  if (!target) return fail(res, '要收藏的内容不存在', 404);

  await execute(
    'INSERT INTO `user_collect` (`openid`, `type`, `target_id`) VALUES (?, ?, ?)',
    [req.openid, type, targetId]
  );
  return ok(res, { collected: true }, '收藏成功');
}

async function check(req, res) {
  const { error, type, targetId } = normalize(req);
  if (error) return fail(res, error);
  const id = await findCollectId(req.openid, type, targetId);
  return ok(res, { collected: !!id });
}

/** 我的收藏：把标题/摘要一起带回来，前端列表直接渲染 */
async function list(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const type = String(req.query.type || '').trim();
  const where = ['`openid` = ?'];
  const params = [req.openid];
  if (type && TABLES[type]) {
    where.push('`type` = ?');
    params.push(type);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`user_collect\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT `id`, `type`, `target_id`, `create_time` FROM `user_collect` ' +
      `${whereSql} ORDER BY ` + '`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  // 批量补齐标题，避免 N+1 查询
  const docIds = rows.filter((r) => r.type === 'doc').map((r) => r.target_id);
  const faultIds = rows.filter((r) => r.type === 'fault').map((r) => r.target_id);

  const docMap = {};
  const faultMap = {};
  if (docIds.length) {
    const placeholders = docIds.map(() => '?').join(',');
    const [edocs, mdocs] = await Promise.all([
      query(`SELECT \`id\`, \`title\`, \`category\` FROM \`electric_doc\` WHERE \`id\` IN (${placeholders})`, docIds),
      query(
        `SELECT d.\`id\`, d.\`title\`, c.\`name\` AS \`category\` FROM \`material_doc\` d ` +
          `LEFT JOIN \`material_category\` c ON c.\`id\` = d.\`category_id\` WHERE d.\`id\` IN (${placeholders})`,
        docIds
      )
    ]);
    edocs.forEach((d) => {
      docMap[d.id] = d;
    });
    mdocs.forEach((d) => {
      if (!docMap[d.id]) docMap[d.id] = d;
    });
  }
  if (faultIds.length) {
    const faults = await query(
      `SELECT \`id\`, \`brand\`, \`type\`, \`code\`, \`title\` FROM \`fault_code\` WHERE \`id\` IN (${faultIds.map(() => '?').join(',')})`,
      faultIds
    );
    faults.forEach((f) => {
      faultMap[f.id] = f;
    });
  }

  const list = rows.map((r) => {
    const doc = docMap[r.target_id] || {};
    const fault = faultMap[r.target_id] || {};
    return {
      ...r,
      title: r.type === 'doc' ? doc.title || '内容已下架' : fault.title || '内容已下架',
      subtitle: r.type === 'doc' ? doc.category || '' : `${fault.brand || ''} ${fault.code || ''}`.trim()
    };
  });

  return ok(res, listResult(list, countRow.total, page, pageSize));
}

module.exports = { add, remove, toggle, check, list };
