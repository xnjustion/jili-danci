// 一次性品牌文案更新：把 system_config 里遗留的工控/电工文案换成英语学习定位
const path = require('path');
const mysql = require(path.join(__dirname, '..', 'node_modules', 'mysql2', 'promise'));
const config = require(path.join(__dirname, '..', 'config'));

const UPDATES = {
  notice: '叽里单词已上线：考纲词库、每日词卡、生活场景对话与跟读练习全部免费使用。',
  home_text: '叽里单词 · 每日英语学习助手',
  disclaimer:
    '本小程序提供的单词释义、例句与学习数据仅供学习参考，请以权威词典和教材为准；学习记录默认保存在本机，登录账号后可跨设备同步。'
};

(async () => {
  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    charset: 'utf8mb4'
  });

  for (const [key, value] of Object.entries(UPDATES)) {
    const [res] = await conn.execute('UPDATE system_config SET config_value=? WHERE config_key=?', [value, key]);
    console.log(key, '->', res.affectedRows, 'row(s)');
  }

  const [after] = await conn.query('SELECT config_key, config_value FROM system_config ORDER BY id');
  console.log(JSON.stringify(after, null, 1));

  await conn.end();
})().catch((e) => {
  console.error('FAILED', e.message);
  process.exit(1);
});