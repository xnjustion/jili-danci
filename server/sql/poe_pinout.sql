-- PoE 以太网引脚：按用户给的 802.3af 图示与「针 / 描述」表重写
SET NAMES utf8mb4;

UPDATE `electric_item`
SET `summary` = 'IEEE 802.3af 数据对供电的八针定义',
    `content` = 'IEEE 802.3af 数据对供电（using data pairs）

img: symbols/poe_rj45_pinout.png

图中两个水晶头是同一根网线的两个视角，线序按 T568B，顶部 1 与 8 为引脚编号。

针    描述
1     RX
2     RX
3     TX
4     DC+
5     DC+
6     TX
7     DC-
8     DC-

描述含义
RX  数据接收
TX  数据发送
DC+ 直流电源正
DC- 直流电源负

读法
引脚 1 / 2 是数据对，同时叠加直流电源
引脚 3 / 6 是另一对数据，承担回线
引脚 4 / 5 与 7 / 8 是空闲对，直接给直流，模式 B 专用这两对

功率等级
802.3af（Type 1）PSE 输出 15.4W，PD 可用 12.95W
802.3at（Type 2 / PoE+）PSE 30W，PD 25.5W
802.3bt（Type 3）60W，（Type 4）90W，四对同时供电

工作电压 44–57V DC。PD 端有桥式整流，不区分正负。
上电前 PSE 先加低压检测 25kΩ 签名电阻，非 PoE 设备不会被烧。

现场要点
· 千兆以上 8 芯全用于数据，供电只能走变压器中心抽头
· 监控球机、无线 AP、门禁读头是典型 PD
· 长距离供电要算线损，Cat5e 单对约 0.1Ω/m
· 无源 PoE 注入器不协商，接错设备会烧口'
WHERE `category_id` = 4 AND `title` = 'PoE 以太网引脚';

SELECT `title`, `summary`, CHAR_LENGTH(`content`) AS len FROM `electric_item`
WHERE `category_id` = 4 AND `title` = 'PoE 以太网引脚';
