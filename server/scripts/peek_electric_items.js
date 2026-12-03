const { query } = require('../config/db');

(async () => {
  const rows = await query("SELECT id, category_id, title, summary, badge, LEFT(content,120) c FROM electric_item WHERE category_id IN (9,15) ORDER BY category_id, sort DESC");
  rows.forEach((r) => {
    console.log('---', r.category_id, r.id, 'badge=' + (r.badge||''), r.title);
    console.log('   摘要:', r.summary);
    console.log('   正文:', (r.c || '').replace(/\n/g, ' / '));
  });
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
