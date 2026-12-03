/**
 * 电工分类图标与缺失分类迁移：
 * 1. 按名称给现有分类绑定图片图标路径（/static/electric-icons/xxx.png）
 * 2. 补齐参考图缺的「高压电工基础」「电工考试习题」两个分类
 * 重复执行安全：先按名称查存在则更新，不存在则插入。
 */
const { query, execute } = require('../config/db');

// 参考图 15 个知识分类：名称 -> [图标文件, 副标题, 主色, 排序]
const KNOWLEDGE = [
  ['弱电系统工程', 'weak-current', '监控 / 门禁 / 网络', '#16B39A', 60],
  ['家用水电施工', 'home-water', '布线与安装要点', '#EF4444', 55],
  ['家用电器维修', 'appliance', '常见故障排查', '#E8544B', 50],
  ['工业电力工程', 'industrial', '配电与电机控制', '#2F7FE3', 45],
  ['高压电工基础', 'high-voltage', '高压设备与安全距离', '#3E6FD6', 43],
  ['电子电路基础', 'circuit', '元器件与基本电路', '#1FA9B8', 40],
  ['电气部件图册', 'parts', '元件实物与符号', '#2F7FE3', 75],
  ['电气安全防护', 'safety', '接地与防护措施', '#F59E0B', 65],
  ['电缆线径公式', 'cable-size', '线径与载流量', '#18A058', 80],
  ['电机常用知识', 'motor', '接线 / 参数 / 转向', '#2F7FE3', 35],
  ['电工考试习题', 'exam', '考点速练与真题解析', '#16B39A', 33],
  ['电工技术基础', 'basic', '基础原理与公式', '#2F7FE3', 30],
  ['电工规程标准', 'standard', '施工与验收规范', '#E8833A', 25],
  ['低压电工基础', 'low-voltage', '低压系统与操作', '#E8743B', 20],
  ['测量工具仪器', 'meter', '万用表 / 钳表 / 兆欧表', '#3E6FD6', 70]
];

(async () => {
  for (const [name, icon, sub, color, sort] of KNOWLEDGE) {
    const img = '/static/electric-icons/' + icon + '.png';
    const row = await queryOneByName(name);
    if (row) {
      await execute(
        'UPDATE electric_category SET icon_img = ?, sub = ?, color = ?, sort = ? WHERE id = ?',
        [img, sub, color, sort, row.id]
      );
      console.log('update', row.id, name);
    } else {
      const r = await execute(
        'INSERT INTO electric_category (name, sub, icon, icon_img, color, link, zone, sort, status) VALUES (?,?,?,?,?,?,?,?,?)',
        [name, sub, name.slice(0, 1), img, color, '', 0, sort, 1]
      );
      console.log('insert', r.insertId, name);
    }
  }
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });

async function queryOneByName(name) {
  const rows = await query('SELECT id FROM electric_category WHERE name = ? LIMIT 1', [name]);
  return rows[0] || null;
}
