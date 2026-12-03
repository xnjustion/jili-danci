const { query, execute } = require('../config/db');
(async () => {
  // 若 cover 字段不存在则新增（封面/彩图地址，/static/... 或完整 URL）
  const cols = await query("SHOW COLUMNS FROM electric_doc LIKE 'cover'");
  if (cols.length === 0) {
    await execute("ALTER TABLE electric_doc ADD COLUMN `cover` varchar(255) NOT NULL DEFAULT '' COMMENT '封面/彩图地址' AFTER `content`");
    console.log('added column cover');
  } else {
    console.log('cover already exists');
  }
  const after = await query("SHOW COLUMNS FROM electric_doc LIKE 'cover'");
  console.log(JSON.stringify(after, null, 1));
  process.exit(0);
})();
