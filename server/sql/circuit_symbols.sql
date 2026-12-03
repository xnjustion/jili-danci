-- 电路符号大全：改为「符号图形 + 英文名称 + 中文名称 + 发音」的结构，并保留原有字母代号速查
-- 图标文件在 client/src/static/symbols/ 下，每行格式：文件名|英文|中文
SET NAMES utf8mb4;

UPDATE `electric_item`
SET `summary` = '图形符号 + 中英对照 · 可发音',
    `content` = '常用电气图形符号（GB/T 4728 / IEC 60617）
左侧是符号图形，中间为标准英文名称，右侧话筒可听英语发音。

symbols/sw_01.png|Switch, 1P|开关 1P
symbols/sw_02.png|Isolator, 1P|隔离开关 1P
symbols/sw_03.png|Circuit Breaker, 1P|断路器 1P
symbols/sw_04.png|Switch-Disconnector, 1P|开关隔离开关 1P
symbols/sw_05.png|Single-Pole Single-Throw (SPST)|单刀单掷 SPST
symbols/sw_06.png|Single-Pole Double-Throw (SPDT)|单刀双掷 SPDT
symbols/sw_07.png|Double-Pole Single-Throw (DPST)|双刀单掷 DPST
symbols/sw_08.png|Double-Pole Double-Throw (DPDT)|双刀双掷 DPDT
symbols/sw_09.png|Manual Switch, 1P|手动开关 1P
symbols/sw_10.png|Thermal Circuit Breaker|热断路器
symbols/sw_11.png|Residual Current Circuit Breaker|剩余电流断路器
symbols/sw_12.png|Normally Closed Contact|常闭触点
symbols/sw_13.png|Circuit Breaker Contact|断路器触点
symbols/sw_14.png|Changeover Contact|转换触点
symbols/sw_15.png|Make-Before-Break Contact|先合后断触点
symbols/sw_16.png|Spring-Return Switch|弹簧复位开关
symbols/sw_17.png|Stay-Put Switch|保持型开关
symbols/sw_18.png|Limit Switch|限位开关
symbols/sw_19.png|Spring-Return Switch, Type 2|弹簧复位开关（二）
symbols/sw_20.png|Spring-Return Switch, Type 3|弹簧复位开关（三）
symbols/base_01.png|Earth|接地
symbols/base_02.png|Protective Earth|保护接地
symbols/base_03.png|Signal Ground|信号接地
symbols/base_04.png|Electrode|电极
symbols/base_05.png|Battery|电池
symbols/base_06.png|Voltage Source|电压源
symbols/base_07.png|Ideal Voltage Source|理想电压源
symbols/base_08.png|Resistor|电阻器
symbols/base_09.png|Resistor, IEC Box Symbol|电阻器（IEC 方框）
symbols/base_10.png|Variable Resistor|可变电阻器
symbols/base_11.png|Preset Resistor|预设电阻器
symbols/base_12.png|Preset Potentiometer|预设电位计
symbols/base_13.png|Potentiometer|电位计
symbols/base_14.png|Attenuator|衰减器
symbols/base_15.png|Switch|开关
symbols/base_16.png|Capacitor|电容器
symbols/base_17.png|Capacitor, Non-Polarized|电容器（无极性）
symbols/base_18.png|Feed-Through Capacitor|穿心电容器
symbols/base_19.png|Three-Terminal Capacitor|电容器（三端）
symbols/base_20.png|Junction Point|连接点

字母代号速查（同一张图里元件用什么字母标注）：
断路器 QF；隔离开关 QS；负荷开关 QL
接触器 KM；继电器 K / KA；时间继电器 KT
热继电器 FR；熔断器 FU；按钮 SB
电动机 M；发电机 G；变压器 T
电流表 PA；电压表 PV；功率表 PW；电度表 PJ
指示灯 HL；电阻 R；电容 C；电感 L
二极管 V；晶体管 VT；晶闸管 VS
行程开关 SQ；接近开关 SQP；光电开关
接地 PE；保护接地 PEN；中性 N
相线 L1 L2 L3（旧标 U V W）

图纸要点：
· 触点状态按「未通电、未动作」绘制
· 常开 NO 画断开，常闭 NC 画闭合
· 同一元件在不同图幅用同一字母加序号标注（如 KM1、KM2）
· 主回路与二次回路分开绘制，用图幅号互相索引'
WHERE `category_id` = 3 AND `title` = '电路符号大全';

SELECT `title`, `summary`, FIND_IN_SET('symbols', REPLACE(`content`, '|', ' ')) AS dummy, CHAR_LENGTH(`content`) AS len
FROM `electric_item` WHERE `category_id` = 3 AND `title` = '电路符号大全';
