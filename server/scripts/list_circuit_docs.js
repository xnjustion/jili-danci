const { query } = require('../config/db');
(async () => {
  const r = await query("SELECT id, title, cover, sort FROM electric_doc WHERE category = '常用电路' ORDER BY sort DESC");
  r.forEach(x => console.log(x.id, '|', x.sort, '|', x.cover, '|', x.title));
  process.exit(0);
})();
