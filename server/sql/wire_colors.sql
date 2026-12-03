-- 电线颜色标准：加入 IEC 线色实物图（中英对照 + 发音），保留各国对照与现场要点
SET NAMES utf8mb4;

UPDATE `electric_item`
SET `summary` = 'IEC 线色实物图 · 中英对照 · 可发音',
    `content` = 'IEC 交流回路标准线色（左侧为实际线色，中间为导线代号英文，右侧话筒可听发音）

IEC AC 标准接法
symbols/wire_a_l.png|Line|相线 L · 棕色
symbols/wire_a_n.png|Neutral|中性线 N · 蓝色
symbols/wire_a_l1.png|Line 1|相线 L1 · 棕色
symbols/wire_a_l2.png|Line 2|相线 L2 · 黑色
symbols/wire_a_l3.png|Line 3|相线 L3 · 灰色
symbols/wire_a_pe.png|Protective Earth|保护地线 PE · 黄绿双色

IEC AC ALTERNATIVE（另一种接法）
symbols/wire_b_l.png|Line|相线 L · 棕色
symbols/wire_b_n.png|Neutral|中性线 N · 蓝色
symbols/wire_b_l1.png|Line 1|相线 L1 · 黑色
symbols/wire_b_l2.png|Line 2|相线 L2 · 棕色
symbols/wire_b_l3.png|Line 3|相线 L3 · 灰色
symbols/wire_b_pe.png|Protective Earth|保护地线 PE · 黄绿双色

两组差在哪：
· 标准接法 L1 棕、L2 黑；另一种接法把 L1 和 L2 的颜色对调
· N 蓝、L3 灰、PE 黄绿，两组的这三根完全一致
· 现场接线前必须实测核对，不能只凭颜色判断相序

各国对照：

中国 GB/T 6995（与 IEC 60446 思路一致）
· 三相相线：L1 黄、L2 绿、L3 红
· 中性线 N：淡蓝
· 保护接地 PE：黄绿双色
· 直流：正极 棕、负极 蓝、接地 黄绿

IEC / 欧洲
· 相线：单相 棕；三相 棕 / 黑 / 灰（即上图标准接法）
· 中性：蓝
· 保护地：黄绿
· 旧色标（红 / 黄 / 蓝为相，黑为中性）已废止

美国 NEC
· 相线：黑（L1）、红（L2）、蓝（L3）
· 中性：白或灰
· 接地：绿、绿黄或裸铜
· 240V 单相：黑 + 红 + 白 + 绿

现场要点：
· 黄绿双色只能做 PE，不得挪作他用
· 淡蓝只做 N（特殊多芯控制电缆除外）
· 三相四线制 PEN 线需在进线处重复接地后再分开
· 二次控制回路：交流常用红、直流常用蓝，规范未强制但要全项目统一
· 检修换线后必须复测相序与绝缘，别只看颜色'
WHERE `category_id` = 3 AND `title` = '电线颜色标准';

SELECT `title`, `summary`, CHAR_LENGTH(`content`) AS len FROM `electric_item` WHERE `category_id` = 3 AND `title` = '电线颜色标准';
