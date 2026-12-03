const { query, execute } = require('../config/db');

(async () => {
  const cats = await query('SELECT id, name, zone, sort, status, icon_img FROM electric_category ORDER BY sort DESC, id ASC');
  cats.forEach((c) => console.log(c.id, c.name, 'zone=' + c.zone, 'sort=' + c.sort, 'img=' + (c.icon_img || '')));
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
