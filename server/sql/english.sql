-- ============================================================
-- 叽里单词 · 建库脚本（MySQL 8.0）
-- 用法：mysql -u root -p < server/sql/english.sql
-- 说明：库名沿用 gongkong（与 server/.env 的 DB_NAME 对应），
--       想换库名把下面三处 gongkong 一起改掉，并同步 .env 即可。
-- ============================================================

CREATE DATABASE IF NOT EXISTS `gongkong`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `gongkong`;

-- ------------------------------------------------------------
-- 1. 普通用户账号（注册/登录，密码 scrypt 加盐哈希）
--    后端 appAuthController 也会自动建这张表，这里显式建一遍便于查结构
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `app_user` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username`    VARCHAR(32)  NOT NULL COMMENT '用户名',
  `password`    VARCHAR(200) NOT NULL COMMENT 'scrypt$salt$hash',
  `nickname`    VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '昵称',
  `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 正常 0 禁用',
  `last_login`  DATETIME     NULL COMMENT '最近登录时间',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '普通用户账号';

-- ------------------------------------------------------------
-- 2. 英语学习进度（按 openid 存，登录后按账号 openid 存；未登录用匿名设备标识）
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `english_progress` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `openid`       VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid；未登录用匿名设备标识',
  `library_name` VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '当前选中词库名',
  `progress`     LONGTEXT     NULL COMMENT '学习进度 JSON：dailyGoal/learnedToday/mastered/masteredPhrases/reviewState',
  `update_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最近更新时间',
  `create_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_openid` (`openid`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '英语学习进度记录';

-- ------------------------------------------------------------
-- 3. 用户反馈
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `feedback` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `openid`      VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid / 账号标识',
  `content`     TEXT         NULL COMMENT '反馈内容',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_openid` (`openid`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '用户反馈';

-- ------------------------------------------------------------
-- 4. 系统配置（键值对：公告 / 首页文案 / 联系方式 / 免责声明）
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `system_config` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `config_key`   VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '配置键',
  `config_value` TEXT         NULL COMMENT '配置值',
  `remark`       VARCHAR(100) NOT NULL DEFAULT '' COMMENT '备注',
  `create_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_key` (`config_key`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '系统配置';

-- ------------------------------------------------------------
-- 种子配置：可在数据库里直接改，或调 PUT /api/config/:key 之外的方式自行维护
-- ------------------------------------------------------------
INSERT INTO `system_config` (`config_key`, `config_value`, `remark`) VALUES
('notice',      '叽里单词已上线：考纲词库、每日词卡、生活场景对话与跟读练习全部免费使用。', '首页公告'),
('home_text',   '叽里单词 · 每日英语学习助手', '首页文案'),
('contact',     '（请在这里填写你的联系方式）', '联系方式'),
('disclaimer',  '本小程序提供的单词释义、例句与学习数据仅供学习参考，请以权威词典和教材为准；学习记录默认保存在本机，登录账号后可同步。', '免责声明')
ON DUPLICATE KEY UPDATE `config_value` = VALUES(`config_value`);