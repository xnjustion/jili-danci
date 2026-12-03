-- ============================================================
-- 工控助手 · 工控资料分类与文档库（MySQL 8.0）
-- 用法：mysql -u root -p gongkong < material.sql
-- 链路：工控页「工控资料」分类网格（图1）→ 分类下文档列表（图2：文件夹分组 + 文档）
-- 说明：
--   1. `material_category` 资料分类：图标文字/主色/排序/上下架
--   2. `material_doc` 文档：所属分类、文件夹分组、标题、文件外链、正文要点
--   3. 本脚本可重复执行（CREATE IF NOT EXISTS + ON DUPLICATE KEY UPDATE）
-- ============================================================

USE `gongkong`;

-- ------------------------------------------------------------
-- 1. 资料分类表（图1 的 20 个图标分类）
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `material_category` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`        VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '分类名称',
  `icon`        VARCHAR(10)  NOT NULL DEFAULT '资' COMMENT '图标文字（1-2 字）',
  `color`       VARCHAR(20)  NOT NULL DEFAULT '#2F7FE3' COMMENT '图标主色',
  `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序，越大越靠前',
  `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 上架 / 0 下架',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_sort` (`sort`),
  KEY `idx_status` (`status`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '工控资料分类';

-- ------------------------------------------------------------
-- 2. 资料文档表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `material_doc` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `category_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '所属分类 ID',
  `group_name`  VARCHAR(80)  NOT NULL DEFAULT '' COMMENT '文件夹分组名，空则直接挂分类下',
  `title`       VARCHAR(150) NOT NULL DEFAULT '' COMMENT '文档标题',
  `doc_type`    VARCHAR(10)  NOT NULL DEFAULT 'doc' COMMENT '类型：folder 文件夹 / doc 文档',
  `file_url`    VARCHAR(255) NOT NULL DEFAULT '' COMMENT '附件/手册外链，可空',
  `summary`     VARCHAR(300) NOT NULL DEFAULT '' COMMENT '列表摘要',
  `content`     LONGTEXT     NULL COMMENT '正文要点（纯文本，换行即分段）',
  `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序，越大越靠前',
  `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 上架 / 0 下架',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_cat` (`category_id`),
  KEY `idx_group` (`group_name`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '工控资料文档';

-- ------------------------------------------------------------
-- 3. 分类种子（图1 20 类，按图中行列顺序）
-- ------------------------------------------------------------
INSERT INTO `material_category` (`id`, `name`, `icon`, `color`, `sort`) VALUES
(1,  '单片机',     '片', '#2F7FE3', 100),
(2,  '变频器',     '变', '#18A058', 99),
(3,  '开发板',     '板', '#6D5BE8', 98),
(4,  'PLC',       'P', '#E2231A', 97),
(5,  '驱动伺服',   '伺', '#0E7C86', 96),
(6,  '开关电源',   '源', '#E2A93B', 95),
(7,  '控制系统',   '控', '#2F7FE3', 94),
(8,  '触摸屏',     '屏', '#7B61FF', 93),
(9,  '传感器',     '感', '#18A058', 92),
(10, '接触器',     '触', '#E2231A', 91),
(11, '通讯编程',   '讯', '#0E7C86', 90),
(12, '仪器仪表',   '仪', '#E2A93B', 89),
(13, '机器视觉',   '视', '#6D5BE8', 88),
(14, '智能机器人', '机', '#2F7FE3', 87),
(15, '工控接线',   '线', '#18A058', 86),
(16, '物联网',     '网', '#7B61FF', 85),
(17, 'FPGA',      'F', '#6D5BE8', 84),
(18, 'PCB/SMT',   '板', '#E2A93B', 83),
(19, '元器件基础', '元', '#0E7C86', 82),
(20, '数控维修',   '数', '#E2231A', 81),
(21, '电梯维修',   '梯', '#2F7FE3', 80),
(22, '电车维修',   '车', '#18A058', 79),
(23, '充电桩',     '桩', '#E2A93B', 78),
(24, '行业相关',   '业', '#8A94A6', 77)
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `icon` = VALUES(`icon`),
  `color` = VALUES(`color`),
  `sort` = VALUES(`sort`);

-- ------------------------------------------------------------
-- 4. 文档种子（以「变频器」分类为例，复刻图2 的文件夹分组与文档项）
--    其余分类先留空，后台可自行添加；file_url 留空表示先录入正文要点。
-- ------------------------------------------------------------
INSERT INTO `material_doc`
  (`category_id`, `group_name`, `title`, `doc_type`, `file_url`, `summary`, `content`, `sort`)
VALUES
-- 变频器（分类 2）：文件夹分组
(2, '变频器合集',           '', 'folder', '', '各品牌变频器资料汇总', '', 100),
(2, '变频器图纸',           '', 'folder', '', '变频器原理图与接线图纸', '', 90),
(2, '变频器培训',           '', 'folder', '', '变频器操作与维修培训教材', '', 80),
(2, '变频器说明书',         '', 'folder', '', '各型号变频器使用说明书', '', 70),
(2, '维修有关图纸',         '', 'folder', '', '变频器维修相关图纸', '', 60),
(2, '工控电路板、变频器维修技术资料', '', 'folder', '', '电路板与变频器维修技术汇编', '', 50),
-- 变频器：文档项（挂在对应分组下，演示数据，正式上线前替换为真实附件）
(2, '工控电路板、变频器维修技术资料', '616G3 安川变频器驱动电路图说', 'doc', '',
  '安川 616G3 驱动板电路图解与关键测点',
  '一、适用机型\n安川 616G3 系列变频器驱动板。\n\n二、看图要点\n1. 先理清整流、母线、逆变桥与驱动光耦的供电链路；\n2. 对比同型号完好板测各路驱动电压与光耦输出；\n3. 重点检查滤波电容、驱动电阻与光耦周边器件。\n\n三、安全提示\n断电后等待母线放电完成再测量，高压回路由持证人员操作。', 40),
(2, '工控电路板、变频器维修技术资料', 'CPU 主板电路之三', 'doc', '',
  'CPU 主板电路解析（三）',
  '一、内容\nCPU 主板供电、晶振、复位与通讯接口电路解析。\n\n二、排查方向\n先测主板各路供电是否正常，再查晶振起振与复位电平；通讯异常时检查电平转换与端子接触。', 30),
(2, '维修有关图纸',           'IC 短路故障的一个检修方法', 'doc', '',
  'IC 短路故障定位与检修思路',
  '一、现象\n通电后某路供电拉低、保险丝或限流电阻动作。\n\n二、检修步骤\n1. 断电测对地电阻，定位短路支路；\n2. 逐路断开/发热件触摸法判断短路 IC；\n3. 更换后先空载测供电，再带负载试运行。\n\n三、注意\n焊接防静电，更换芯片核对型号与引脚定义。', 20)
ON DUPLICATE KEY UPDATE
  `group_name` = VALUES(`group_name`),
  `title` = VALUES(`title`),
  `doc_type` = VALUES(`doc_type`),
  `file_url` = VALUES(`file_url`),
  `summary` = VALUES(`summary`),
  `content` = VALUES(`content`),
  `sort` = VALUES(`sort`);
