-- ============================================================
-- 后台管理系统迁移脚本（在 7 张业务表之外新增，不影响小程序）
-- 用法：mysql -u root -p < admin.sql
-- 说明：默认账号 admin / admin123 仅用于初装联调，登录后请立即修改密码
-- ============================================================

USE `gongkong`;

CREATE TABLE IF NOT EXISTS `admin_user` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username`    VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '登录账号',
  `password`    VARCHAR(32)  NOT NULL DEFAULT '' COMMENT 'PBKDF2 哈希；历史 MD5 用户登录后自动升级',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '后台管理员账号';

INSERT INTO `admin_user` (`username`, `password`)
VALUES ('admin', MD5('admin123'))
ON DUPLICATE KEY UPDATE `username` = `username`;
