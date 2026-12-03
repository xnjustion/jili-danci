-- ============================================================
-- 工控助手 数据库初始化脚本（MySQL 8.0）
-- 用法：mysql -u root -p < init.sql
-- 说明：7 张业务表一次建齐，后期不需要改动结构
-- ============================================================

CREATE DATABASE IF NOT EXISTS `gongkong`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `gongkong`;

-- ------------------------------------------------------------
-- 1. 故障码表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `fault_code` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `brand`       VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '品牌名',
  `type`        VARCHAR(20)  NOT NULL DEFAULT '' COMMENT '设备类型：变频器/伺服/PLC',
  `code`        VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '故障码',
  `title`       VARCHAR(120) NOT NULL DEFAULT '' COMMENT '故障名称',
  `desc`        TEXT         NULL COMMENT '故障解释',
  `solve`       TEXT         NULL COMMENT '排查解决方法',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_brand_type` (`brand`, `type`),
  KEY `idx_code` (`code`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '设备故障码库';

-- ------------------------------------------------------------
-- 2. 电工资料表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `electric_doc` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `title`       VARCHAR(150) NOT NULL DEFAULT '' COMMENT '标题',
  `category`    VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '分类：强电/弱电/工控/元器件',
  `content`     LONGTEXT     NULL COMMENT '图文内容（支持 HTML）',
  `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序，越大越靠前',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_category` (`category`),
  KEY `idx_sort` (`sort`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '电工图文资料';

-- ------------------------------------------------------------
-- 3. 计算器历史记录表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `calc_history` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `openid`      VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid',
  `type`        VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '计算类型',
  `content`     TEXT         NULL COMMENT '参数内容',
  `result`      TEXT         NULL COMMENT '计算结果',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_openid_time` (`openid`, `create_time`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '计算器历史记录';

-- ------------------------------------------------------------
-- 4. 用户收藏表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_collect` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `openid`      VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid',
  `type`        VARCHAR(20)  NOT NULL DEFAULT '' COMMENT '收藏类型：doc/fault',
  `target_id`   INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '关联数据 ID',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_target` (`openid`, `type`, `target_id`),
  KEY `idx_openid` (`openid`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '用户收藏';

-- ------------------------------------------------------------
-- 5. 维保工单台账表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_ledger` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `openid`       VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid',
  `project_name` VARCHAR(150) NOT NULL DEFAULT '' COMMENT '项目名称',
  `address`      VARCHAR(200) NOT NULL DEFAULT '' COMMENT '地址',
  `device_name`  VARCHAR(150) NOT NULL DEFAULT '' COMMENT '设备名',
  `fault_desc`   TEXT         NULL COMMENT '故障现象',
  `solve_method` TEXT         NULL COMMENT '处理方案',
  `replace_part` VARCHAR(255) NOT NULL DEFAULT '' COMMENT '更换配件',
  `update_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间（修改工单用）',
  `create_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_openid_time` (`openid`, `create_time`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '维保工单台账';

-- ------------------------------------------------------------
-- 6. 用户反馈表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `feedback` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `openid`      VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid',
  `content`     TEXT         NULL COMMENT '反馈内容',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_openid` (`openid`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '用户反馈';

-- ------------------------------------------------------------
-- 7. 系统配置表（键值对）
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

-- ============================================================
-- 以下为演示数据（喂狗数据，正式上线前请用后台或 SQL 替换成真实资料）
-- ============================================================

INSERT INTO `system_config` (`config_key`, `config_value`, `remark`) VALUES
('notice',      '工控助手已上线：故障码查询、电工资料、常用计算器、维保台账全部免费使用。', '首页公告'),
('home_text',   '电工工控随身工具箱', '首页文案'),
('contact',     '微信：gongkong_helper（工作日 9:00-18:00 回复）', '联系方式'),
('disclaimer',  '本小程序提供的故障码、资料与计算结果仅供现场参考，实际检修请以设备厂家手册为准，操作时务必断电挂牌并由持证人员作业。', '免责声明')
ON DUPLICATE KEY UPDATE `config_value` = VALUES(`config_value`);

INSERT INTO `electric_doc` (`title`, `category`, `content`, `sort`) VALUES
('万用表测电压/电阻/通断的正确姿势', '强电',
 '<p>1. 测电压：挡位打到对应电压档，表笔并联在被测点，先黑后红。</p><p>2. 测电阻：必须断电，被测回路放电后再测，手不要同时捏住两支表笔。</p><p>3. 测通断：蜂鸣档，电阻小于约 30Ω 视为导通。</p><p>4. 安全：测量 380V 及以上必须戴绝缘手套，使用 CAT III 以上表笔。</p>', 100),
('三相异步电机星三角启动接线要点', '强电',
 '<p>1. 星三角只适用于额定运行为三角形的电机（380V 三角接法）。</p><p>2. 星形启动时相电压降为线电压的 1/√3，启动转矩与启动电流均降为 1/3。</p><p>3. 必须做机械与电气双重互锁，切换时间一般 3~10s，按负载惯量调整。</p><p>4. 六根出线 U1V1W1 / U2V2W2 接错会出现反转或堵转，试车前先点动确认方向。</p>', 90),
('PLC 输入输出接线与常见干扰处理', '工控',
 '<p>1. 输入端 NPN/PNP 接法必须与传感器类型匹配，公用端 COM 接线不能混。</p><p>2. 输出端带感性负载（接触器线圈、电磁阀）必须并续流二极管或 RC 吸收。</p><p>3. 信号线与动力线分桥架走，间距建议 200mm 以上，交叉时垂直交叉。</p><p>4. 模拟量信号用屏蔽双绞线，屏蔽层单端接地。</p>', 80);

INSERT INTO `fault_code` (`brand`, `type`, `code`, `title`, `desc`, `solve`) VALUES
('三菱', '变频器', 'E.OC1', '加速时过电流',
 '加速运行中，输出电流超过额定电流的约 200%，变频器保护停机。',
 '1. 检查电机绕组是否短路/接地；2. 加速时间是否设置过短，适当加长 Pr.7；3. 负载是否卡阻或机械抱死；4. 转矩提升 Pr.0 是否过大；5. 检查输出侧是否有短路或对地漏电。'),
('三菱', '变频器', 'E.OC2', '恒速时过电流',
 '恒速运行中输出电流异常增大触发保护。',
 '1. 负载是否突变（堵料、卡链）；2. 输出侧接触器是否在运行中吸合/断开；3. 电机绝缘是否下降；4. 检查变频器与电机容量匹配情况。'),
('三菱', '变频器', 'E.OC3', '减速时过电流',
 '减速过程中再生能量过大导致过电流。',
 '1. 延长减速时间 Pr.8；2. 是否加装了制动单元/制动电阻且阻值合适；3. 负载惯量过大时可启用 Pr.30 再生制动功能。'),
('三菱', '变频器', 'E.OV1', '加速时再生过电压',
 '加速中直流母线电压超过约 400V（220V 级）/800V（400V 级）。',
 '1. 检查输入电压是否偏高；2. 是否有能量回馈型负载（如起重下放）；3. 加装制动电阻并设定 Pr.30；4. 检查制动单元接线。'),
('三菱', '变频器', 'E.THM', '电机过载',
 '电子热保护判定电机过载。',
 '1. 核对 Pr.9 电机额定电流设定是否与实际铭牌一致；2. 负载是否长期超载；3. 电机散热是否良好；4. 低速长期运行需改用独立外置热保护。'),
('三菱', '变频器', 'E.THT', '变频器过载',
 '逆变器输出电流超过额定 150% 且持续超时。',
 '1. 检查负载与变频器容量是否匹配；2. 输出侧是否有短路；3. 环境温度是否过高导致降额；4. 长期低频运行需核算实际输出电流。'),
('西门子', '变频器', 'F0001', '过电流',
 '变频器输出电流超过最大允许值，功率单元关断。',
 '1. 检查电机电缆是否短路/接地；2. 负载是否过重或机械卡死；3. 斜坡上升时间 p1120 是否过短；4. 检查电机数据辨识是否完成；5. 功率单元是否损坏。'),
('西门子', '变频器', 'F0002', '直流母线过电压',
 '直流母线电压超过上限（400V 级约 820V）。',
 '1. 检查进线电压；2. 延长减速时间 p1121；3. 加装制动电阻并激活制动功能 p1237；4. 检查制动单元与电阻是否断路。'),
('西门子', '变频器', 'F0003', '直流母线欠电压',
 '母线电压低于下限，常见于进线失电或缺相。',
 '1. 检查进线断路器、熔断器、接触器是否吸合；2. 是否缺相；3. 主接触器控制回路是否正常；4. 电网瞬时压降过大时启用自动重启 p1210。'),
('西门子', '变频器', 'F0004', '变频器过热',
 '功率单元散热器温度超过允许值。',
 '1. 检查风扇是否运转、滤网是否堵塞；2. 柜内温度是否过高、散热空间是否足够；3. 负载长期过载导致损耗增大；4. 温度传感器线路是否正常。'),
('西门子', '变频器', 'F0011', '电机过载',
 '电机热模型计算值超过允许。',
 '1. 核对电机铭牌参数是否准确输入（p0304~p0311）；2. 负载是否过大；3. 电机过载保护阈值 p0640 设置是否合理；4. 环境温度与电机冷却条件。'),
('西门子', '变频器', 'F0022', '功率单元故障',
 '功率单元检测到硬件异常（IGBT、电流检测等）。',
 '1. 断电等待 5 分钟后复位送电；2. 检查输出侧绝缘；3. 反复出现需联系厂家更换功率单元；4. 检查接地是否良好，排除干扰。'),
('西门子', '变频器', 'F0070', 'CB 通讯故障',
 '与通讯板（CB）之间的通讯报文在规定时间内未收到。',
 '1. 检查通讯电缆（DP/PROFINET）接头与终端电阻；2. 主站是否正常运行；3. 波特率与站号设置；4. 屏蔽层接地是否规范。'),
('台达', '变频器', 'OC', '过电流',
 '输出电流超过额定值约 200%（视机型），变频器跳脱。',
 '1. 检查电机是否短路；2. 加减速时间是否过短；3. 负载是否异常；4. 检查 U/V/W 输出接线。'),
('台达', '变频器', 'OV', '过电压',
 '直流母线电压过高跳脱。',
 '1. 检查输入电源电压；2. 减速时间加长；3. 加装制动电阻（需机型支持）；4. 排除能量回馈负载冲击。'),
('台达', '变频器', 'OH', '过热',
 '散热器温度过高。',
 '1. 清理风扇与散热片灰尘；2. 改善柜内通风；3. 检查风扇是否损坏；4. 环境温度是否超过 50℃。'),
('台达', '变频器', 'GF', '接地故障',
 '输出侧对地短路电流异常。',
 '1. 用摇表测电机与电缆对地绝缘；2. 检查电缆是否破损；3. 排除电机受潮；4. 检查是否误接地。'),
('汇川', '伺服', 'Err.410', '主回路欠压',
 '母线电压低于驱动器允许下限。',
 '1. 检查输入电源与缺相；2. 排查主回路接触器与整流桥；3. 电网瞬时跌落；4. 电源容量是否足够。'),
('汇川', '伺服', 'Err.420', '主回路过压',
 '母线电压超过允许上限。',
 '1. 检查输入电压；2. 电机减速过快导致回馈能量大，延长减速时间；3. 加装制动电阻。'),
('汇川', '伺服', 'Err.234', '编码器通讯异常',
 '驱动器与编码器之间数据异常。',
 '1. 检查编码器电缆屏蔽与接地；2. 电缆是否松动或断线；3. 编码器供电是否正常；4. 排除伺服电机侧干扰。');

-- ------------------------------------------------------------
-- 8. 后台管理员账号表（后台管理系统用，小程序不访问）
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_user` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username`    VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '登录账号',
    `password`    VARCHAR(32)  NOT NULL DEFAULT '' COMMENT 'PBKDF2 哈希；历史 MD5 用户登录后自动升级',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '后台管理员账号';

-- 默认账号 admin / admin123，登录后请立即修改
INSERT INTO `admin_user` (`username`, `password`)
VALUES ('admin', MD5('admin123'))
ON DUPLICATE KEY UPDATE `username` = `username`;

-- ------------------------------------------------------------
-- 9. 电工工具箱分类表（首页分类网格，后台「电工」模块可编辑）
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `electric_category` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`        VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '分类名称',
  `sub`         VARCHAR(100) NOT NULL DEFAULT '' COMMENT '副标题/一句话说明',
  `icon`        VARCHAR(10)  NOT NULL DEFAULT '电' COMMENT '图标文字（1-2 字）',
  `color`       VARCHAR(20)  NOT NULL DEFAULT '#2F7FE3' COMMENT '图标主色',
  `link`        VARCHAR(120) NOT NULL DEFAULT '' COMMENT '直接跳转的小程序页面路径，空则进列表',
  `zone`        TINYINT      NOT NULL DEFAULT 0 COMMENT '展示区：0 下方网格 / 1 顶部彩卡 / 2 白卡区',
  `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序，越大越靠前',
  `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 上架 / 0 下架',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_sort` (`sort`),
  KEY `idx_status` (`status`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '电工工具箱分类';

-- ------------------------------------------------------------
-- 10. 分类下的图文条目表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `electric_item` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `category_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '所属分类 ID',
  `title`       VARCHAR(150) NOT NULL DEFAULT '' COMMENT '条目标题',
  `summary`     VARCHAR(300) NOT NULL DEFAULT '' COMMENT '列表摘要',
  `content`     LONGTEXT     NULL COMMENT '正文（纯文本，换行即分段）',
  `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序，越大越靠前',
  `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 上架 / 0 下架',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_category` (`category_id`),
  KEY `idx_sort` (`sort`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '电工分类下的图文条目';

-- 这两张表的种子数据（17 个分类 + 34 条图文）在 electric.sql 里，
-- 建库后执行：mysql -u root -p gongkong < electric.sql

-- ------------------------------------------------------------
-- 11. 英语学习进度记录表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `english_progress` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `openid`      VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '微信 openid；未登录用匿名设备标识',
  `library_name` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '当前选中词库名',
  `progress`    LONGTEXT     NULL COMMENT '学习进度 JSON：dailyGoal/learnedToday/mastered/masteredPhrases/reviewState',
  `update_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最近更新时间',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_openid` (`openid`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '英语学习进度记录';

