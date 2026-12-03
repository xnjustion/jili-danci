/**
 * 幂等创建英语学习记录表 english_progress。
 * 每条记录对应一个用户（openid），整份学习进度以 JSON 列保存，便于整体回读/覆盖。
 */
const { pool, execute, queryOne } = require('../config/db');

const SQL = `
CREATE TABLE IF NOT EXISTS \`english_progress\` (
  \`id\`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  \`openid\`      VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid；未登录用匿名设备标识',
  \`library_name\` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '当前选中词库名',
  \`progress\`    LONGTEXT     NULL COMMENT '学习进度 JSON：dailyGoal/learnedToday/mastered/masteredPhrases/reviewState',
  \`update_time\` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最近更新时间',
  \`create_time\` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_openid\` (\`openid\`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '英语学习进度记录';
`;

(async () => {
  try {
    await execute(SQL);
    const row = await queryOne('SHOW TABLES LIKE "english_progress"');
    console.log('english_progress ready:', !!row);
    await pool.end();
  } catch (e) {
    console.error('建表失败：', e.message);
    process.exit(1);
  }
})();
