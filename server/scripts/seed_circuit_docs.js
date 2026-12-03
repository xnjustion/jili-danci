const fs = require('fs');
const path = require('path');
const { query, execute } = require('../config/db');

// 前 20 个课题标题（与 circuit-01..20.jpg 一一对应）
const TITLES = [
  '简单的自锁', '第二种具有过载保护', '点动控制线路', '长动控制线路', '点动及长动',
  '点动及长期运行', '多地点控制', '带故障指示灯的电路', '带指示灯的自锁电路', '外置线圈交流接触器',
  '零线互锁电机正反转', '工作指示灯和停止指示灯接线彩图', '间歇循环运', '两个时间继电器',
  '最简单的一个电机间歇运行工作', '最简单的延时启动', '最简单的延时停止', '最实用的长期运行和点动运行',
  '最合理的电机启动延时停止线路', '正反转双重互锁直接正反转控制线路'
];

const CATEGORY = '常用电路';
const IMG_DIR = path.join(__dirname, '..', 'public', 'images', 'circuit');

(async () => {
  // 幂等：删除本批已存在的同分类彩图记录（按 cover 前缀匹配），避免重复插入
  await execute("DELETE FROM electric_doc WHERE category = ? AND cover LIKE '/static/images/circuit/%'", [CATEGORY]);

  let inserted = 0;
  for (let i = 0; i < TITLES.length; i++) {
    const fname = `circuit-${String(i + 1).padStart(2, '0')}.jpg`;
    const abs = path.join(IMG_DIR, fname);
    if (!fs.existsSync(abs)) {
      console.log('MISSING', fname);
      continue;
    }
    const cover = `/static/images/circuit/${fname}`;
    const title = TITLES[i];
    const content = `<p>本课题为「${title}」实物接线彩图，对照图中标注的端子编号与线色理解主电路与控制回路。</p><p>提示：实际接线前务必断电挂牌，参数与元件型号以现场设备及厂家手册为准。</p>`;
    const sort = 1000 - i;
    const r = await execute(
      'INSERT INTO electric_doc (title, category, content, cover, sort) VALUES (?,?,?,?,?)',
      [title, CATEGORY, content, cover, sort]
    );
    inserted++;
    console.log('inserted', r.insertId, title, cover);
  }

  const total = await queryOneCount();
  console.log('INSERTED', inserted, 'total in 常用电路:', total);
  process.exit(0);

  async function queryOneCount() {
    const r = await query('SELECT COUNT(*) AS n FROM electric_doc WHERE category = ?', [CATEGORY]);
    return r[0].n;
  }
})();
