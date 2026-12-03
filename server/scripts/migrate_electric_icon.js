const { query, execute } = require('../config/db');

(async () => {
  const cols = await query("SHOW COLUMNS FROM electric_category LIKE 'icon_img'");
  if (!cols.length) {
    await execute(
      "ALTER TABLE electric_category ADD COLUMN icon_img VARCHAR(120) NOT NULL DEFAULT '' AFTER `icon`"
    );
    console.log('icon_img column added');
  } else {
    console.log('already exists');
  }
  const c = await query('SHOW COLUMNS FROM electric_category');
  console.log(c.map((x) => x.Field).join(','));
  process.exit(0);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
