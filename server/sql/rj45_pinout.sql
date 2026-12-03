-- 以太网线（RJ-45）引脚：在原有内容基础上加入 568B / 568A / 交叉线三张图与引脚功能表
SET NAMES utf8mb4;

UPDATE `electric_item`
SET `summary` = 'T568A / T568B 线序、交叉线与引脚功能',
    `content` = 'RJ-45 八芯网线线序（TIA/EIA-568）

下面三张图是同一个 8 芯水晶头的正面视角，顶部 1 与 8 为引脚编号，条纹线即为白条纹线对。

EIA/TIA-568B
img: symbols/rj45_568b.png

568B 线序（国内综合布线最常用）
引脚 1  橙白
引脚 2  橙
引脚 3  绿白
引脚 4  蓝
引脚 5  蓝白
引脚 6  绿
引脚 7  棕白
引脚 8  棕

EIA/TIA-568A
img: symbols/rj45_568a.png

568A 线序
引脚 1  绿白
引脚 2  绿
引脚 3  橙白
引脚 4  蓝
引脚 5  蓝白
引脚 6  橙
引脚 7  棕白
引脚 8  棕

568A 与 568B 的区别只有一处：橙对和绿对互换（1/2 与 3/6 两组对调），蓝对和棕对不动。

交叉线的压法（一端 A、一端 B）
img: symbols/rj45_crossover.png

左端按 568A、右端按 568B 压出来的就是交叉线
左端的绿白绿（1/2）对上右端的橙白橙
左端的橙白橙（3/6）对上右端的绿白绿
两端其余线对不变

各引脚功能（Top View 视角）
针      描述
1       (TX D1 +) Transmit data +
2       (TX D1-) Transmit data -
3       (RX D2 +) Receive data +
4       (BI D3 +) Bi-directional data +
5       (BI D3-) Bi-directional data -
6       (RX D2 -) Receive data -
7       (BI D4 +) Bi-directional data +
8       (BI D4 -) Bi-directional data -

TX 发送，RX 接收，BI 双向，D1 至 D4 是差分对编号
百兆只用 1 / 2 / 3 / 6 四芯，一对发送、一对接收
千兆八芯全用，四对同时双向传输

线对分配
对 1 = 4 / 5（蓝）
对 2 = 1 / 2
对 3 = 3 / 6
对 4 = 7 / 8

两端怎么配
直通：两端同一标准（B-B 或 A-A），接交换机、路由器
交叉：一端 A 一端 B，用于老设备直连
现在网口普遍支持 Auto-MDIX，交叉线基本不需要了

现场要点
· 双绞的一对必须落在同一线对上，拆对会掉速
· 水晶头压完要测 8 芯通断和线序，别只测通
· 屏蔽线要接屏蔽层，否则不如非屏蔽
· 1 / 2 与 3 / 6 互换这类错线序，表现为百兆不通、千兆降速'
WHERE `category_id` = 4 AND `title` = '以太网线（RJ-45）引脚';

SELECT `title`, `summary`, CHAR_LENGTH(`content`) AS len FROM `electric_item`
WHERE `category_id` = 4 AND `title` = '以太网线（RJ-45）引脚';
