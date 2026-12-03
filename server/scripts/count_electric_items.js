const { query } = require('../config/db');

(async () => {
  const cats = await query('SELECT id, name FROM electric_category ORDER BY sort DESC, id ASC');
  const counts = {};
  (await query('SELECT category_id, COUNT(*) n FROM electric_item GROUP BY category_id'))
    .forEach((r) => (counts[r.category_id] = r.n));
  cats.forEach((c) => console.log(c.id, c.name, (counts[c.id] || 0) + '条'));
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
