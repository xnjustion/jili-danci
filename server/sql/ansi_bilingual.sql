-- ANSI 设备编号改为中英双语条目：编号|英文标准名|中文名
SET NAMES utf8mb4;

UPDATE `electric_item`
SET `summary` = 'IEEE C37.2 编号 · 中英对照 · 可发音',
    `content` = 'ANSI/IEEE C37.2 标准设备功能编号（括号内为美标图纸常见用法）
左侧是编号，中间为标准英文名称，右侧话筒可听英语发音。

1|Master Element|主元件
2|Time Delay Starting or Closing Relay|延时启动或关闭继电器
3|Checking or Interlocking Relay|检查或联锁继电器
4|Master Contactor|主接触器
5|Stopping Device|停止装置
6|Starting Circuit Breaker|启动断路器
7|Rate of Change Relay|变化率继电器
8|Control Power Disconnecting Device|控制电源断开装置
9|Reversing Device|反向装置
10|Unit Sequence Switch|单元顺序开关
11|Multi-function Device|多功能设备
12|Overspeed Device|超速装置
13|Synchronous-speed Device|同步转速装置
14|Underspeed Device|欠速装置
15|Speed or Frequency Matching Device|速度或频率匹配装置
16|Data Communication Device|数据通信装置
17|Shunting or Discharge Switch|分流或放电开关
18|Accelerating or Decelerating Device|加速或减速装置
19|Starting-to-Running Transition Contactor|启动转运行过渡接触器
20|Electrically Operated Valve|电动阀
21|Distance Relay|距离继电器
22|Trip Device|跳闸装置
23|Temperature Control Device|温度控制装置
24|Volts per Hertz Relay|伏赫比继电器
25|Synchronizing or Synchronism-check Device|同步或同期检查装置
26|Apparatus Thermal Device|设备热保护装置
27|Undervoltage Relay|欠压继电器
28|Flame Detector|火焰检测器
29|Isolating Contactor|隔离接触器
30|Annunciator Relay|信号继电器
31|Separate Excitation Device|独立励磁装置
32|Directional Power Relay|方向功率继电器
33|Position Switch|位置开关
34|Master Sequence Device|主顺序装置
35|Brush-Operating or Slip-Ring Short-Circuiting Device|电刷操作或滑环短接装置
36|Polarity or Polarizing Voltage Device|极性或极化电压装置
37|Undercurrent or Underpower Relay|欠流或欠功率继电器
38|Bearing Protective Device|轴承保护装置
39|Mechanical Condition Monitor|机械状态监视装置
40|Field Relay|励磁（失磁）继电器
41|Field Circuit Breaker|励磁回路断路器
42|Running Circuit Breaker|运行断路器
43|Manual Transfer or Selector Device|手动切换或选择装置
44|Unit Sequence Starting Relay|单元顺序启动继电器
45|Reverse-phase or Phase-Balance Current Relay|反相或相平衡电流继电器
46|Reverse-phase or Phase-Balance Voltage Relay|反相或相平衡电压继电器
47|Phase Sequence Voltage Relay|相序电压继电器
48|Incomplete Sequence Relay|不完整顺序继电器
49|Machine or Transformer Thermal Relay|电机或变压器热继电器
50|Instantaneous Overcurrent or Rate-of-Rise Relay|瞬时过流或上升率继电器
51|AC Time Overcurrent Relay|交流延时过流继电器
52|AC Circuit Breaker|交流断路器
53|Exciter or DC Generator Relay|励磁机或直流发电机继电器
54|High-speed DC Circuit Breaker|高速直流断路器
55|Power Factor Relay|功率因数继电器
56|Field Application Relay|励磁应用继电器
57|Short-circuiting or Grounding Device|短接或接地装置
58|Rectification Failure Relay|整流故障继电器
59|Overvoltage Relay|过压继电器
60|Voltage or Current Balance Relay|电压或电流平衡继电器
61|Machine Split Phase Current Balance Relay|电机分相电流平衡继电器
62|Time-delay Stopping or Opening Relay|延时停止或断开继电器
63|Pressure Switch|压力开关
64|Ground Detector Relay|接地检测继电器
65|Governor|调速器
66|Notching or Jogging Device|分级或点动装置
67|AC Directional Overcurrent Relay|交流方向过流继电器
68|Blocking Relay|闭锁继电器
69|Permissive Control Device|许可控制装置
70|Rheostat|变阻器
71|Liquid Level Switch|液位开关
72|DC Circuit Breaker|直流断路器
73|Load-resistor Contactor|负载电阻接触器
74|Alarm Relay|报警继电器
75|Position Changing Mechanism|位置变更机构
76|DC Overcurrent Relay|直流过流继电器
77|Pulse Transmitter|脉冲发送器
78|Phase-angle Measuring or Out-of-Step Protective Relay|相角测量或失步保护继电器
79|AC Reclosing Relay|交流重合闸继电器
80|Flow Switch|流量开关
81|Frequency Relay|频率继电器
82|DC Reclosing Relay|直流重合闸继电器
83|Automatic Selective Control or Transfer Relay|自动选择控制或切换继电器
84|Operating Mechanism|操作机构
85|Carrier or Pilot-wire Receiver Relay|载波或导引线接收继电器
86|Lockout Relay|锁定继电器
87|Differential Protective Relay|差动保护继电器
88|Auxiliary Motor or Motor Generator|辅助电机或电动发电机组
89|Line Switch|线路开关
90|Regulating Device|调节装置
91|Voltage Directional Relay|电压方向继电器
92|Voltage and Power Directional Relay|电压与功率方向继电器
93|Field Changing Contactor|励磁变更接触器
94|Tripping or Trip-free Relay|跳闸或自由跳闸继电器
95|Reserved for future assignment|保留（未分配）
96|Bus Differential Relay|母线差动继电器'
WHERE `category_id` = 3 AND `title` = 'ANSI标准设备编号';

SELECT `title`, `summary`, CHAR_LENGTH(`content`) AS len FROM `electric_item` WHERE `category_id` = 3 AND `title` = 'ANSI标准设备编号';

-- 设备编号后缀字母表（跟在编号后表示用途或位置，如 52a、86T、51N）
DELETE FROM `electric_item` WHERE `category_id` = 3 AND `title` = '设备编号后缀';

INSERT INTO `electric_item` (`category_id`, `title`, `summary`, `badge`, `content`, `sort`, `status`) VALUES
(3, '设备编号后缀', 'IEEE C37.2 后缀字母中英对照 · 可发音', 'SU',
'IEEE C37.2 设备编号后缀字母（跟在编号后面表示设备用途或位置，如 52a、86T、51N）
左侧是后缀，中间为标准英文，右侧话筒可听英语发音。

A|Alarm|报警
BK|Brake|制动
BL|Block (Valve)|块（阀）
BP|Bypass|旁路
BT|Bus Tie|母线联络
BU|Backup|备用
C|Capacitor, Condenser, Compensator, Carrier Current, Case, Compressor|电容器、调相机、补偿器、载波、外壳、压缩机
CA|Cathode|阴极
CH|Check (Valve)|止回阀
D|Discharge (Valve)|排放（阀）
DC|Direct Current|直流

说明：
· 后缀不改变编号本身的功能，只细分同一功能下的不同设备
· 多个后缀可叠加，如 51N 表示中性点过流，86T 表示跳闸闭锁
· 与编号合写时通常小写，如 52a 表示 52 号断路器的辅助触点 a', 121, 1);

SELECT `title`, `summary`, `sort`, CHAR_LENGTH(`content`) AS len FROM `electric_item` WHERE `category_id` = 3 ORDER BY `sort` DESC;
