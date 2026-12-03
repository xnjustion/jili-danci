/**
 * 电工知识条目种子补齐（幂等）：
 * - 按分类名称解析 category_id
 * - 标题已存在则跳过，不存在则插入；不删后台已录内容
 * - 正文纯文本，换行分段；summary 一句话；badge 短标记可留空
 * 每个知识分类补齐到 10~12 条。
 */
const { query, execute } = require('../config/db');

// 数据结构：分类名 -> [ { title, summary, badge, content, sort }, ... ]
const SEED = require('./electric_items_seed');

(async () => {
  const nameToId = {};
  (await query('SELECT id, name FROM electric_category')).forEach((c) => {
    nameToId[c.name] = c.id;
  });

  let inserted = 0;
  let skipped = 0;
  for (const [catName, items] of Object.entries(SEED)) {
    const catId = nameToId[catName];
    if (!catId) {
      console.warn('!! 分类不存在，跳过：' + catName);
      continue;
    }
    for (const it of items) {
      const exist = await query(
        'SELECT id FROM electric_item WHERE category_id = ? AND title = ? LIMIT 1',
        [catId, it.title]
      );
      if (exist.length) {
        skipped++;
        continue;
      }
      await execute(
        'INSERT INTO electric_item (category_id, title, summary, badge, content, sort, status) VALUES (?,?,?,?,?,?,?)',
        [catId, it.title, it.summary || '', it.badge || '', it.content || '', it.sort || 0, 1]
      );
      inserted++;
    }
  }
  console.log(`inserted=${inserted} skipped=${skipped}`);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
