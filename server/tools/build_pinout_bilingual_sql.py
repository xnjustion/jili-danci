# -*- coding: utf-8 -*-
"""生成「引脚定义资料」26 条双语正文 SQL
正文约定（由 client/src/pages/electric/detail.vue 解析）：
  images  ->  img: symbols/xxx.png         整宽插图
  terms   ->  编号|English|中文             行尾话筒，点读英文
  其余     ->  普通段落
"""

ITEMS = []


def p(text):
    return ("p", text)


def img(name):
    return ("img", name)


def t(num, en, zh):
    return ("t", num, en, zh)


ITEMS.append({
    "id": 80,
    "body": [
        p("PoE 供电只用一根网线，数据与直流电同时跑在一对或两对线上，交换机每个网口都能直接带起摄像头、无线 AP、门禁读头。下图是一只 6 口 PoE 交换机，插上网线就能供电。"),
        img("pin_poe.png"),
        p("引脚定义（IEEE 802.3af，T568B 线序 · 点右侧话筒读英文）"),
        t("1", "RX + (Data pair)", "数据接收 · 正"),
        t("2", "RX - (Data pair)", "数据接收 · 负"),
        t("3", "TX + (Data pair)", "数据发送 · 正"),
        t("4", "DC + (Power pair)", "直流供电 · 正"),
        t("5", "DC + (Power pair)", "直流供电 · 正"),
        t("6", "TX - (Data pair)", "数据发送 · 负"),
        t("7", "DC - (Power pair)", "直流供电 · 负"),
        t("8", "DC - (Power pair)", "直流供电 · 负"),
        p("说明：1、2、3、6 是百兆以太网的数据线对，4、5 与 7、8 是两对备用线，PoE 就是把直流电叠在这两对上空余的线对上，这叫 Mode B；也有设备把电直接叠加在数据线对上，叫 Mode A。千兆 PoE 八根线全部收发数据，只能走 Mode A，靠共模叠加供电，所以千兆不能拆线对。"),
        img("poe_rj45_pinout.png"),
        p("功率等级：802.3af 每口 15.4W 上限（PD 端约 12.95W）；802.3at（PoE+）每口 30W；802.3bt 每口 60W 或 90W，对应 4 对线全用。"),
        p("现场要点：接 PoE 摄像头先确认它是 af 还是 at，供电不足会反复重启；网线必须 8 芯全通，4 芯线只能跑到百兆且不能走千兆 PoE；两端水晶头压线顺序保持 T568B 一致。"),
    ],
})

ITEMS.append({
    "id": 81,
    "body": [
        p("RJ-45 就是常说的网线水晶头，8 根针压在 8 芯双绞线上。下面是一张标准网线的实物，头部能看到 8 个金针和压线卡口。"),
        img("pin_rj45.png"),
        p("引脚定义（以 T568B 线序为准 · 点右侧话筒读英文）"),
        t("1", "TX D1 + (Transmit data +)", "发送数据 · 正"),
        t("2", "TX D1 - (Transmit data -)", "发送数据 · 负"),
        t("3", "RX D2 + (Receive data +)", "接收数据 · 正"),
        t("4", "BI D3 + (Bi-directional +)", "双向数据 · 正"),
        t("5", "BI D3 - (Bi-directional -)", "双向数据 · 负"),
        t("6", "RX D2 - (Receive data -)", "接收数据 · 负"),
        t("7", "BI D4 + (Bi-directional +)", "双向数据 · 正"),
        t("8", "BI D4 - (Bi-directional -)", "双向数据 · 负"),
        p("线对分配：1-2 是一对（橙白/橙），3-6 是一对（绿白/绿），4-5 是一对（蓝/蓝白），7-8 是一对（棕白/棕）。百兆只用到 1、2、3、6 四根，千兆八根全用。"),
        img("rj45_568b.png"),
        p("EIA/TIA-568B：橙白、橙、绿白、蓝、蓝白、绿、棕白、棕。国内工程默认用 B 标，两端都按 B 压叫直通线，接交换机、路由器、摄像头。"),
        img("rj45_568a.png"),
        p("EIA/TIA-568A：绿白、绿、橙白、蓝、蓝白、橙、棕白、棕。与 B 标只差橙绿两对互换，老工程和部分运营商用 A 标。"),
        img("rj45_crossover.png"),
        p("交叉线的压法：一端 A、一端 B，把收对和发对调过来。现在网卡普遍支持自动翻转，交叉线基本只在老设备上才需要。"),
        p("现场要点：压线前先核对线对是否成对绞在 1-2、3-6、4-5、7-8 上，最常见的故障是线序压错导致千兆掉百兆；剥线长度控制在 12mm 左右，太长外露会串扰；压完用测线仪确认 8 芯逐芯点亮。"),
    ],
})

ITEMS.append({
    "id": 82,
    "body": [
        p("RJ-9、RJ-11、RJ-14、RJ-25、RJ-48 是同一种电话水晶头家族，区别只在针数和线对数量：RJ-9 四针、RJ-11 六针两芯、RJ-14 六针四芯、RJ-25 六针六芯、RJ-48 八针。"),
        img("pin_rj11.png"),
        p("引脚定义（RJ-11 六针位，实际只压中间两芯 · 点右侧话筒读英文）"),
        t("1", "Not used", "未接线"),
        t("2", "Spare pair", "备用线对"),
        t("3", "Tip (Line A)", "电话线 A 端（Tip）"),
        t("4", "Ring (Line B)", "电话线 B 端（Ring）"),
        t("5", "Spare pair", "备用线对"),
        t("6", "Not used", "未接线"),
        p("说明：单路电话只压 3、4 两芯；两路电话（RJ-14）压 2、3、4、5，第二路走 2、5；RJ-25 六芯全用。RJ-9 四针是话机听筒线用的，比 RJ-11 窄一圈，插不进 RJ-11 的座。"),
        p("现场要点：电话线不分正负，交换 3、4 位置照样能通；做门禁、报警主机接线时常把 2、5 当电源或信号，接线前先量电压，别把 48V 铃流当数据线接进主板。"),
    ],
})

ITEMS.append({
    "id": 83,
    "body": [
        p("SCART 是欧洲老电视、投影、DVD 上那种扁平的 21 针接口，一根线同时传 RGB 视频、立体声、复合视频和控制信号。下面是一只 21 针公头 SCART 的实物。"),
        img("pin_scart.png"),
        p("引脚定义（21 针 · 点右侧话筒读英文）"),
        t("1", "Audio out right", "右声道输出"),
        t("2", "Audio in right", "右声道输入"),
        t("3", "Audio out left", "左声道输出"),
        t("4", "Audio ground", "音频地"),
        t("5", "Blue ground", "蓝信号地"),
        t("6", "Audio in left", "左声道输入"),
        t("7", "Blue in", "蓝信号输入"),
        t("8", "Status switch", "状态切换（16:9 识别）"),
        t("9", "Green ground", "绿信号地"),
        t("10", "Data 2", "控制数据 2"),
        t("11", "Green in", "绿信号输入"),
        t("12", "Data 1", "控制数据 1"),
        t("13", "Red ground", "红信号地"),
        t("14", "Data ground", "数据地"),
        t("15", "Red in", "红信号输入"),
        t("16", "Blanking", "消隐（RGB 快速切换）"),
        t("17", "Video ground", "视频地"),
        t("18", "Video in ground", "视频输入地"),
        t("19", "Video out", "复合视频输出"),
        t("20", "Video in", "复合视频输入"),
        t("21", "Shield", "外壳屏蔽地"),
        p("说明：想让 SCART 走 RGB 而不是复合视频，16 脚必须给 1~3V 的消隐电平，同时 8 脚给 16:9 识别电压，很多老游戏机就是靠这两根线切换画质的。"),
        p("现场要点：SCART 线内部屏蔽层多，接触不良多半是 20 脚复合视频或 16 脚消隐没接；转 HDMI 时要用带供电的转换盒，纯线转不了。"),
    ],
})

ITEMS.append({
    "id": 84,
    "body": [
        p("USB 接口从 A 型、B 型一路演化到 Type-C，针脚越来越多但前四根一直是供电加快速差分对。下面是一只 Type-C 母座的实物，中间那排就是 24 个触点。"),
        img("pin_usbc.png"),
        p("引脚定义（Type-C 母座 A 面，B 面镜像对称 · 点右侧话筒读英文）"),
        t("A1", "GND", "地"),
        t("A2", "TX1 + (SuperSpeed)", "高速发送 1 · 正"),
        t("A3", "TX1 - (SuperSpeed)", "高速发送 1 · 负"),
        t("A4", "VBUS", "供电 +5V"),
        t("A5", "CC1 (Configuration)", "配置通道 1"),
        t("A6", "D + (USB 2.0)", "USB2.0 数据正"),
        t("A7", "D - (USB 2.0)", "USB2.0 数据负"),
        t("A8", "SBU1 (Sideband)", "边带通道 1"),
        t("A9", "VBUS", "供电 +5V"),
        t("A10", "RX2 - (SuperSpeed)", "高速接收 2 · 负"),
        t("A11", "RX2 + (SuperSpeed)", "高速接收 2 · 正"),
        t("A12", "GND", "地"),
        p("说明：Type-C 正反插都通，是因为 A、B 两面完全镜像，插上后由 CC1、CC2 判断方向再切换通道。老式 USB-A、USB-B 只有 4 针：1 VBUS 供电、2 D- 数据负、3 D+ 数据正、4 GND 地，顺序不能反，反了会烧设备。"),
        p("现场要点：维修时先量 VBUS 有没有 5V，再量 D+/D- 对地阻值，两边应基本对称；CC 脚虚焊会让充电器不认设备、只能慢充；Type-C 线分 2.0 线和全功能线，只有全功能线才带高速差分对。"),
    ],
})

ITEMS.append({
    "id": 85,
    "body": [
        p("HDMI 一根线同时走视频、音频和双向控制，A 型是最常见的梯形 19 针口。下面是一只 HDMI A 型母座的实物，能看到上排 19 个触点。"),
        img("pin_hdmi.png"),
        p("引脚定义（HDMI A 型 19 针 · 点右侧话筒读英文）"),
        t("1", "TMDS Data2 +", "TMDS 数据 2 · 正"),
        t("2", "TMDS Data2 shield", "TMDS 数据 2 屏蔽"),
        t("3", "TMDS Data2 -", "TMDS 数据 2 · 负"),
        t("4", "TMDS Data1 +", "TMDS 数据 1 · 正"),
        t("5", "TMDS Data1 shield", "TMDS 数据 1 屏蔽"),
        t("6", "TMDS Data1 -", "TMDS 数据 1 · 负"),
        t("7", "TMDS Data0 +", "TMDS 数据 0 · 正"),
        t("8", "TMDS Data0 shield", "TMDS 数据 0 屏蔽"),
        t("9", "TMDS Data0 -", "TMDS 数据 0 · 负"),
        t("10", "TMDS Clock +", "TMDS 时钟 · 正"),
        t("11", "TMDS Clock shield", "TMDS 时钟 屏蔽"),
        t("12", "TMDS Clock -", "TMDS 时钟 · 负"),
        t("13", "CEC", "设备互联控制"),
        t("14", "Utility", "厂商保留（以太网/HEC）"),
        t("15", "SCL (DDC)", "DDC 时钟"),
        t("16", "SDA (DDC)", "DDC 数据"),
        t("17", "DDC / CEC ground", "DDC 与 CEC 地"),
        t("18", "+5V power", "+5V 供电"),
        t("19", "Hot plug detect", "热插拔检测"),
        p("说明：三对 TMDS 传 RGB 三原色的串行数据，一对 TMDS 传时钟，所以 19 针里 12 根都是高速差分。15、16 两根 DDC 就是读 EDID 的通道，19 脚 HPD 决定主机认不认显示器。"),
        p("现场要点：黑屏但接口有 5V，多半是 19 脚 HPD 没通或 EDID 读不到；热插拔容易打坏 18 脚供电和 HPD，插拔前先关电更稳；长距离传输要用带芯片的光纤 HDMI 线，普通铜线超过 15 米容易掉帧。"),
    ],
})

ITEMS.append({
    "id": 86,
    "body": [
        p("VGA 是老式模拟视频接口，15 针分三排，靠 RGB 三路模拟信号加行场同步出画面。下面是一只 VGA 母座与公头的实物。"),
        img("pin_vga.png"),
        p("引脚定义（VGA 15 针，DE-15 · 点右侧话筒读英文）"),
        t("1", "Red (Analog)", "红色模拟信号"),
        t("2", "Green (Analog)", "绿色模拟信号"),
        t("3", "Blue (Analog)", "蓝色模拟信号"),
        t("4", "Monitor ID 2", "显示器识别 2"),
        t("5", "GND", "地"),
        t("6", "Red ground", "红信号地"),
        t("7", "Green ground", "绿信号地"),
        t("8", "Blue ground", "蓝信号地"),
        t("9", "+5V (DDC)", "DDC +5V 供电"),
        t("10", "Sync ground", "同步信号地"),
        t("11", "Monitor ID 0", "显示器识别 0"),
        t("12", "DDC data", "DDC 数据"),
        t("13", "Horizontal sync", "行同步"),
        t("14", "Vertical sync", "场同步"),
        t("15", "DDC clock", "DDC 时钟"),
        p("说明：1、2、3 是 0.7V 左右的模拟电平，不是数字信号，所以线越长越糊；6、7、8 三根单独的地是给三路信号做回流用的，和 5、10 的总地要分开走，混在一起会出彩边。"),
        p("现场要点：偏色先看对应那一路的地（6/7/8）有没有虚焊；能显示但分辨率不对，多半是 12、15 脚 DDC 断了读不到 EDID；VGA 转 HDMI 必须用带芯片的转换器，无源转接头不通。"),
    ],
})

ITEMS.append({
    "id": 87,
    "body": [
        p("DVI 是 VGA 和 HDMI 之间的过渡接口，数字部分用 TMDS，模拟部分还留着 RGB 兼容老设备。24+5 是最全的规格，数字模拟都能出。"),
        img("pin_dvi.png"),
        p("引脚定义（DVI-I 24+5 针 · 点右侧话筒读英文）"),
        t("1", "TMDS Data2 -", "TMDS 数据 2 · 负"),
        t("2", "TMDS Data2 +", "TMDS 数据 2 · 正"),
        t("3", "TMDS Data2/4 shield", "TMDS 数据 2/4 屏蔽"),
        t("4", "TMDS Data4 -", "TMDS 数据 4 · 负（双链路）"),
        t("5", "TMDS Data4 +", "TMDS 数据 4 · 正（双链路）"),
        t("6", "DDC clock", "DDC 时钟"),
        t("7", "DDC data", "DDC 数据"),
        t("8", "Analog vertical sync", "模拟场同步"),
        t("9", "TMDS Data1 -", "TMDS 数据 1 · 负"),
        t("10", "TMDS Data1 +", "TMDS 数据 1 · 正"),
        t("11", "TMDS Data1/3 shield", "TMDS 数据 1/3 屏蔽"),
        t("12", "TMDS Data3 -", "TMDS 数据 3 · 负（双链路）"),
        t("13", "TMDS Data3 +", "TMDS 数据 3 · 正（双链路）"),
        t("14", "+5V power", "+5V 供电"),
        t("15", "GND", "地"),
        t("16", "Hot plug detect", "热插拔检测"),
        t("17", "TMDS Data0 -", "TMDS 数据 0 · 负"),
        t("18", "TMDS Data0 +", "TMDS 数据 0 · 正"),
        t("19", "TMDS Data0/5 shield", "TMDS 数据 0/5 屏蔽"),
        t("20", "TMDS Data5 -", "TMDS 数据 5 · 负（双链路）"),
        t("21", "TMDS Data5 +", "TMDS 数据 5 · 正（双链路）"),
        t("22", "TMDS Clock shield", "TMDS 时钟屏蔽"),
        t("23", "TMDS Clock +", "TMDS 时钟 · 正"),
        t("24", "TMDS Clock -", "TMDS 时钟 · 负"),
        t("C1", "Analog red", "模拟红"),
        t("C2", "Analog green", "模拟绿"),
        t("C3", "Analog blue", "模拟蓝"),
        t("C4", "Analog H sync", "模拟行同步"),
        t("C5", "Analog ground", "模拟地"),
        p("说明：单链路 DVI 只用到 0、1、2 三对数据，最高 1920×1200；双链路把 3、4、5 三对也用上，才能跑到 2560×1600。DVI-D 只有数字针，DVI-I 多出 C1~C5 五根模拟针，外观一眼能分。"),
        p("现场要点：DVI 转 HDMI 是无源直通，只需针脚对应，便宜好用；DVI-I 转 VGA 必须用转换头把 C1~C5 和 5、6、7、8、10 接出来，随便买个 DVI-D 转接头是不出图的。"),
    ],
})

ITEMS.append({
    "id": 88,
    "body": [
        p("RS-232 是工控设备最经典的串口，9 针 D 型口（DB9）最常用，只有 3 根线就能通信：2 收、3 发、5 地。下面是一只 DB9 公头的实物。"),
        img("pin_db9.png"),
        p("引脚定义（DB9 公头 · 点右侧话筒读英文）"),
        t("1", "DCD (Data carrier detect)", "载波检测"),
        t("2", "RXD (Receive data)", "接收数据"),
        t("3", "TXD (Transmit data)", "发送数据"),
        t("4", "DTR (Data terminal ready)", "数据终端就绪"),
        t("5", "GND (Signal ground)", "信号地"),
        t("6", "DSR (Data set ready)", "数据设备就绪"),
        t("7", "RTS (Request to send)", "请求发送"),
        t("8", "CTS (Clear to send)", "清除发送"),
        t("9", "RI (Ring indicator)", "振铃指示"),
        p("说明：2、3 是交叉接的，A 设备的 TXD 接 B 设备的 RXD；5 是信号地必须接，不接地会乱码。4、6 和 7、8 是硬件流控，三线制通信时把 4-6、7-8 短接可以骗过要求流控的设备。"),
        p("现场要点：不通信先量 2、3 有没有 -7V 左右的负电平，RS-232 用负逻辑，静默时 TXD 应为负压；USB 转 232 的线选 FT232 或 CH340 芯片，便宜线经常丢包；RS-485 是两线差分，不能直接接 232 的针脚。"),
    ],
})

ITEMS.append({
    "id": 89,
    "body": [
        p("FireWire（IEEE 1394）是早期苹果设备和工业相机的串行总线，6 针带供电、4 针只传数据。下面是一只 6P 1394 母座的实物。"),
        img("pin_firewire.png"),
        p("引脚定义（IEEE 1394 六针 · 点右侧话筒读英文）"),
        t("1", "VP (Power)", "供电正"),
        t("2", "VG (Ground)", "供电地"),
        t("3", "TPB -", "双绞对 B · 负"),
        t("4", "TPB +", "双绞对 B · 正"),
        t("5", "TPA -", "双绞对 A · 负"),
        t("6", "TPA +", "双绞对 A · 正"),
        p("说明：TPA、TPB 两对差分线双向复用，收发都走这两对，所以 1394 是全双工对等总线，任何设备都能当主机。四针版本只有 3~6 四个数据针，没有 1、2 供电，用四转六的线时设备要靠自身供电。"),
        p("现场要点：1394 接口带电插拔容易打坏 PHY 芯片，工业相机建议先断电再接线；线材最長 4.5 米，串接超过 63 台会断链。"),
    ],
})

ITEMS.append({
    "id": 90,
    "body": [
        p("Molex 大 4P 是老式硬盘、光驱、风扇用的电源接口，四根针两种电压：12V 和 5V，各配一根地。下面是一只大 4P 电源头的实物。"),
        img("pin_molex.png"),
        p("引脚定义（大 4P，从黄线一侧数 · 点右侧话筒读英文）"),
        t("1", "+12V (Yellow wire)", "+12V（黄线）"),
        t("2", "GND (Black wire)", "地（黑线）"),
        t("3", "GND (Black wire)", "地（黑线）"),
        t("4", "+5V (Red wire)", "+5V（红线）"),
        p("说明：黄 12V、红 5V、两根黑都是地，两个地夹在中间是为了让 12V 和 5V 各自有回流路径。接口是 D 型防插反的，插不进就别硬掰。"),
        p("现场要点：老硬盘不转先量黄线有没有 12V、红线有没有 5V，两个地要都通；用万用表量时黑表笔接黑线，红表笔对黄、红分别量，读数差超过 5% 说明电源老化；给工控板供电不建议用大 4P，接触电阻偏大，长期带载会发烫。"),
    ],
})

ITEMS.append({
    "id": 91,
    "body": [
        p("SATA 分数据线和电源线两种接头，都是 L 型防呆。数据线七针四对差分，电源线十五针三种电压。下面是一根 SATA 数据线的实物。"),
        img("pin_sata.png"),
        p("引脚定义（SATA 数据段 7 针 · 点右侧话筒读英文）"),
        t("1", "GND", "地"),
        t("2", "A + (Transmit pair)", "发送对 · 正"),
        t("3", "A - (Transmit pair)", "发送对 · 负"),
        t("4", "GND", "地"),
        t("5", "B - (Receive pair)", "接收对 · 负"),
        t("6", "B + (Receive pair)", "接收对 · 正"),
        t("7", "GND", "地"),
        p("电源段 15 针按三针一组分组（点右侧话筒读英文）"),
        t("P1", "3.3V x3 (pins 1 to 3)", "3.3V 供电（1~3 针）"),
        t("P2", "GND x3 (pins 4 to 6)", "地（4~6 针）"),
        t("P3", "5V x3 (pins 7 to 9)", "5V 供电（7~9 针）"),
        t("P4", "GND x3 (pins 10 to 12)", "地（10~12 针）"),
        t("P5", "12V x3 (pins 13 to 15)", "12V 供电（13~15 针）"),
        p("说明：数据段四根差分线两发两收，每对旁边都有独立的地做屏蔽回流，所以七针里三个地。电源段三针并联是为了降低接触电阻，3.3V 现在多数硬盘已经不用了。"),
        p("现场要点：硬盘不识别先换数据线，SATA 线最容易出问题是折弯处断芯；电源段用劣质转接线会导致 12V 跌落，机械盘会咔咔响；SATA 线最长 1 米，超过容易 CRC 报错。"),
    ],
})

ITEMS.append({
    "id": 92,
    "body": [
        p("Lightning 是苹果 2012 年之后的 8 针接口，正反插都通，靠触点重排实现自动换向。下面是一只 Lightning 母座的实物，能看到 8 个金针。"),
        img("pin_lightning.png"),
        p("引脚定义（Lightning 8 针 · 点右侧话筒读英文）"),
        t("1", "GND", "地"),
        t("2", "L0p (Data minus)", "数据 0 · 正（D-）"),
        t("3", "L0n (Data plus)", "数据 0 · 负（D+）"),
        t("4", "ID0 (Accessory ID)", "识别脚"),
        t("5", "PWR (VBUS)", "供电正"),
        t("6", "L1n (Data 1)", "数据 1 · 负"),
        t("7", "L1p (Data 1)", "数据 1 · 正"),
        t("8", "GND", "地"),
        p("说明：8 个针里两对差分加两个地，正插和反插时主控会自动把针序镜像过来，所以插反也能充电。ID0 负责握手，非原装线常常卡在这一步，出现「不支持此配件」。"),
        p("现场要点：充不上电先清洁母座里的氧化层，Lightning 针脚细，灰尘一堵就接触不良；换尾插时注意 5 脚 PWR 和 1、8 脚 GND 的走线，焊偏会烧充电 IC。"),
    ],
})

ITEMS.append({
    "id": 93,
    "body": [
        p("Dock 连接器是苹果 2003 到 2012 年用的 30 针接口，音频、视频、USB、1394、供电全塞在一起。下面是一只 30 针 Dock 母座的实物。"),
        img("pin_dock.png"),
        p("引脚定义（30 针关键脚 · 点右侧话筒读英文）"),
        t("1", "GND", "地"),
        t("2", "USB D -", "USB 数据负"),
        t("3", "USB D +", "USB 数据正"),
        t("4", "USB +5V", "USB 供电"),
        t("5", "Accessory detect", "附件检测"),
        t("6", "Device detect", "设备检测"),
        t("8", "FireWire TPA -", "1394 差分 A · 负"),
        t("10", "FireWire TPA +", "1394 差分 A · 正"),
        t("11", "GND", "地"),
        t("15", "FireWire power", "1394 供电"),
        t("18", "Audio out left", "左声道输出"),
        t("19", "Audio out right", "右声道输出"),
        t("20", "Composite video out", "复合视频输出"),
        t("21", "Audio in left", "左声道输入"),
        t("23", "+3.3V", "+3.3V 供电"),
        t("25", "Audio in right", "右声道输入"),
        t("27", "Audio return", "音频地"),
        t("30", "GND", "地"),
        p("说明：30 针里 2、3 是 USB 数据，18~25 是模拟音视频，8~15 是 1394 差分和供电，中间还夹着识别脚。老设备识别不到 Docking 就是因为 5、6 两个检测脚没拉到规定电平。"),
        p("现场要点：30 针座子容易氧化，接触不良表现为「充电时断时续」，用橡皮擦金手指能救急；改 USB 供电时要并接 4 脚和 1、11、30 脚的地，单接一个地会带不动。"),
    ],
})

ITEMS.append({
    "id": 94,
    "body": [
        p("DisplayPort 是免授权费的数字视频接口，20 针，四对主通道加一对辅助通道，能直接驱动高刷高分屏。下面是一只 DP 20 针母座的实物。"),
        img("pin_dp.png"),
        p("引脚定义（DP 20 针 · 点右侧话筒读英文）"),
        t("1", "Lane0 +", "主通道 0 · 正"),
        t("2", "GND", "地"),
        t("3", "Lane0 -", "主通道 0 · 负"),
        t("4", "Lane1 +", "主通道 1 · 正"),
        t("5", "GND", "地"),
        t("6", "Lane1 -", "主通道 1 · 负"),
        t("7", "Lane2 +", "主通道 2 · 正"),
        t("8", "GND", "地"),
        t("9", "Lane2 -", "主通道 2 · 负"),
        t("10", "Lane3 +", "主通道 3 · 正"),
        t("11", "GND", "地"),
        t("12", "Lane3 -", "主通道 3 · 负"),
        t("13", "GND", "地"),
        t("14", "CONFIG1", "配置脚 1"),
        t("15", "AUX + (Channel)", "辅助通道 · 正"),
        t("16", "GND", "地"),
        t("17", "AUX - (Channel)", "辅助通道 · 负"),
        t("18", "Hot plug detect", "热插拔检测"),
        t("19", "Return", "回流地"),
        t("20", "DP power", "DP 供电"),
        p("说明：四对主通道可以拆成 4 通道跑高分高刷，也可以降成 2 通道；AUX 是双向低速通道，负责读 EDID 和链路训练（link training）。DP 口有卡扣和免卡扣两种，插拔时别硬拽。"),
        p("现场要点：能识别但不定时黑屏，多半是 link training 失败，换认证线材或降刷新率；DP 转 HDMI 需要主动转换芯片，无源头只能单向且常见黑屏；18 脚 HPD 不通主机就不认显示器。"),
    ],
})

ITEMS.append({
    "id": 95,
    "body": [
        p("PS/2 是早期键鼠用的 6 针 Mini-DIN 圆口，键盘紫、鼠标绿，两种针脚定义完全一样，只是数据内容不同。下面是一只 6P Mini-DIN 母座的实物。"),
        img("pin_ps2.png"),
        p("引脚定义（6 针 Mini-DIN · 点右侧话筒读英文）"),
        t("1", "Data", "数据"),
        t("2", "Not connected", "未接线"),
        t("3", "GND", "地"),
        t("4", "+5V", "+5V 供电"),
        t("5", "Clock", "时钟"),
        t("6", "Not connected", "未接线"),
        p("说明：真正干活的只有 1、3、4、5 四根，2、6 是空脚。主机提供 5V 和时钟，设备在时钟下降沿送数据，所以调用时序错就会丢码。"),
        p("现场要点：PS/2 不支持热插拔，带电插拔经常烧主板上的保险电阻；键盘不认先量 4 脚有没有 5V，再量 3 脚地；现在多用 USB 转 PS/2 转接头，注意选带芯片的，纯线转接头只对部分键盘有效。"),
    ],
})

ITEMS.append({
    "id": 96,
    "body": [
        p("LED 是最基础的发光元件，只有两个引脚：长脚是阳极接正，短脚是阴极接负。下面是一颗 3mm 直插红光 LED 的实物，长脚和短脚一眼可分。"),
        img("pin_led.png"),
        p("引脚定义（直插 LED 两极 · 点右侧话筒读英文）"),
        t("A", "Anode (long leg)", "阳极（长脚 · 正）"),
        t("K", "Cathode (short leg)", "阴极（短脚 · 负）"),
        p("说明：LED 是二极管，必须串限流电阻，不能直接接电源。红色压降约 1.8~2.2V、绿蓝白约 3.0~3.4V，按 (电源电压 - 压降) ÷ 目标电流算阻值，指示用 5~20mA 就够。"),
        p("现场要点：不亮先量阳极有没有正向电压，再量电阻有没有开路；管壳边缘有一圈小平台的一侧是阴极，贴片 LED 则看背面 T 形标记或缺口；反向击穿电压只有 5V 左右，接反不亮但不一定坏，接反又超压才会烧。"),
    ],
})

ITEMS.append({
    "id": 97,
    "body": [
        p("ISO 10487 是车载音响的标准尾线定义，分成 A 组（电源与信号）和 B 组（四路喇叭），各 8 针。下面是一套 ISO 车载音响尾线的实物。"),
        img("pin_iso.png"),
        p("A 组：电源与控制（点右侧话筒读英文）"),
        t("A4", "+12V permanent (red)", "常电 +12V（红）"),
        t("A7", "+12V ACC (yellow)", "点火 ACC +12V（黄）"),
        t("A8", "GND (black)", "地（黑）"),
        t("A5", "Antenna power (blue)", "天线电源（蓝）"),
        t("A6", "Illumination (orange)", "背光照明（橙）"),
        t("A2", "Mute / phone", "电话静音"),
        t("A1", "Not used", "未用"),
        t("A3", "Not used", "未用"),
        p("B 组：四路喇叭（点右侧话筒读英文）"),
        t("B1", "Rear left +", "后左喇叭 · 正"),
        t("B2", "Rear left -", "后左喇叭 · 负"),
        t("B3", "Front left +", "前左喇叭 · 正"),
        t("B4", "Front left -", "前左喇叭 · 负"),
        t("B5", "Front right +", "前右喇叭 · 正"),
        t("B6", "Front right -", "前右喇叭 · 负"),
        t("B7", "Rear right +", "后右喇叭 · 正"),
        t("B8", "Rear right -", "后右喇叭 · 负"),
        p("说明：A4 是常电，接反了会导致断电后设置丢失；A7 是 ACC，钥匙拧到 ACC 才有电，开机信号靠它。喇叭的 +、- 不能接反，接反会让相位抵消，低音变薄。"),
        p("现场要点：换车机前先量 A4 有没有 12V，A7 拧钥匙才有电；喇叭线不要直接搭铁试，功放输出是 BTL 桥式，搭铁会烧功放；不同车系 A 组针序有差异，德系与日系要对一下车型线序表。"),
    ],
})

ITEMS.append({
    "id": 98,
    "body": [
        p("OBD-II 是车上统一的 16 针诊断口，位置一般在驾驶座附近，读故障码、看实时数据都从这里进。下面是一只 16 针 OBD-II 母座的实物，两排各 8 针。"),
        img("pin_obd.png"),
        p("引脚定义（OBD-II 16 针 · 点右侧话筒读英文）"),
        t("1", "OEM specific", "厂商自定义"),
        t("2", "Bus + (J1850 PWM)", "总线正（J1850）"),
        t("3", "OEM specific", "厂商自定义"),
        t("4", "Chassis ground", "车身地"),
        t("5", "Signal ground", "信号地"),
        t("6", "CAN High", "CAN 高"),
        t("7", "K line (ISO 9141)", "K 线"),
        t("8", "OEM specific", "厂商自定义"),
        t("9", "OEM specific", "厂商自定义"),
        t("10", "Bus - (J1850 PWM)", "总线负（J1850）"),
        t("11", "OEM specific", "厂商自定义"),
        t("12", "OEM specific", "厂商自定义"),
        t("13", "OEM specific", "厂商自定义"),
        t("14", "CAN Low", "CAN 低"),
        t("15", "L line (ISO 9141)", "L 线"),
        t("16", "Battery +12V", "蓄电池 +12V"),
        p("说明：现在主流车用 6、14 两根 CAN，早期车型还有 7 脚 K 线和 2、10 脚 J1850。4 是车身地、5 是信号地，两个地必须都接，只接一个会读不到数据。"),
        p("现场要点：诊断仪连不上先量 16 脚有没有 12V、4 和 5 是否都通；CAN 线要用示波器看差分波形，两条线静态都在 2.5V 附近；别克、雪佛兰部分车型 2 脚还会挂二级总线，别当空脚处理。"),
    ],
})

ITEMS.append({
    "id": 99,
    "body": [
        p("XLR 就是常说的卡侬头，三针平衡传输，抗干扰强，专业音频和舞台 DMX 灯控都用它。下面是一只三芯 XLR 卡侬插头的实物。"),
        img("pin_xlr.png"),
        p("引脚定义（三芯 XLR · 点右侧话筒读英文）"),
        t("1", "Shield / ground", "屏蔽地"),
        t("2", "Hot (positive)", "热端 · 正"),
        t("3", "Cold (negative)", "冷端 · 负"),
        p("说明：2 热 3 冷是现在的标准，老设备有的 2、3 反接，接上后声音会反相，多话筒一起用时低频会互相抵消。1 脚是屏蔽，必须单独走，不能和 2、3 的芯线绞在一起。"),
        p("现场要点：话筒没声先看 1 脚屏蔽有没有断，再看 2、3 有没有接反；长距离传声用平衡接法，几十米都不容易起交流声；DMX512 灯控也用 XLR，但它是 5 针且是数字信号，不能和音频线混用。"),
    ],
})

ITEMS.append({
    "id": 100,
    "body": [
        p("MIDI 用 5 针 DIN 接口传乐器控制数据，只单向传输，所以设备上分 MIDI IN、MIDI OUT、MIDI THRU 三个口。下面是一只 5 针 DIN MIDI 母座的实物。"),
        img("pin_midi.png"),
        p("引脚定义（5 针 DIN · 点右侧话筒读英文）"),
        t("1", "Not connected", "未接线"),
        t("2", "Shield (MIDI IN only)", "屏蔽（仅输入口接地）"),
        t("3", "Not connected", "未接线"),
        t("4", "+5V via 220 ohm", "+5V（串 220Ω）"),
        t("5", "Data", "数据"),
        p("说明：MIDI 用的是 5V 电流环，靠光耦隔离传数据，所以 2 脚只在 MIDI IN 上接地，MIDI OUT 的 2 脚要悬空，否则会形成地环。3 脚是屏蔽/备用，多数设备不用。"),
        p("现场要点：不出音先试换 2、4 针，很多非标线把 2、4 接反了；线长不要超过 15 米；USB 转 MIDI 的设备要装驱动，别只插上就等识别。"),
    ],
})

ITEMS.append({
    "id": 101,
    "body": [
        p("3.5mm 音频插孔是最常见的耳机口，TRS 三极、TRRS 四极两种。三极只有左右声加地，四极多一路话筒或视频。下面是一只 3.5mm PJ-306 母座的实物。"),
        img("pin_jack.png"),
        p("引脚定义（TRS / TRRS · 点右侧话筒读英文）"),
        t("T", "Tip (Left channel)", "尖端 · 左声道"),
        t("R", "Ring (Right channel)", "环 · 右声道"),
        t("S", "Sleeve (Ground)", "套 · 地"),
        t("M", "Second ring (Mic)", "第二环 · 话筒（仅 TRRS）"),
        p("说明：插头从尖端往后依次是 T、R、R2、S。TRRS 有美标（CTIA：左、右、地、麦）和国标（OMTP：左、右、麦、地）两种，后两段地麦互换，插错会出现声音闷、麦克风不工作。"),
        p("现场要点：单边声道不响，多半是 T 或 R 触点氧化，用插拔几次或酒精棉签清理；插上后有杂音，检查 S 套筒的接地弹片有没有压紧；做 DIY 线时先量插头各段通断，别把左右声道短在一起。"),
    ],
})

ITEMS.append({
    "id": 102,
    "body": [
        p("Thunderbolt 3 和 4 直接用 Type-C 外形，除了 USB 的数据还跑 PCIe 和 DisplayPort，靠接口旁边的闪电标识别。下面是笔记本上一个带闪电标的 Type-C 口实物。"),
        img("pin_tb.png"),
        p("引脚定义（Type-C 外形 A 面 · 点右侧话筒读英文）"),
        t("A1", "GND", "地"),
        t("A2", "TX1 + (SuperSpeed)", "高速发送 1 · 正"),
        t("A3", "TX1 - (SuperSpeed)", "高速发送 1 · 负"),
        t("A4", "VBUS", "供电"),
        t("A5", "CC1 (Configuration)", "配置通道 1"),
        t("A6", "D + (USB 2.0)", "USB2.0 数据正"),
        t("A7", "D - (USB 2.0)", "USB2.0 数据负"),
        t("A8", "SBU1 (Sideband)", "边带通道 1"),
        t("A9", "VBUS", "供电"),
        t("A10", "RX2 - (SuperSpeed)", "高速接收 2 · 负"),
        t("A11", "RX2 + (SuperSpeed)", "高速接收 2 · 正"),
        t("A12", "GND", "地"),
        p("说明：雷电口有主控芯片，同样四对高速差分在没有雷电设备时降级成 USB 3.2 或 DP 输出，接上雷电设备就切成 PCIe 通道。SBU1、SBU2 在 DP 交替模式下传 AUX。"),
        p("现场要点：口子能充电但不认外接屏，先确认是不是全功能口，很多轻薄本只有一个口带全功能；雷电线和普通 Type-C 线外观一样但芯片不同，用普通线接雷电硬盘盒会掉速到 USB 速度。"),
    ],
})

ITEMS.append({
    "id": 103,
    "body": [
        p("SD 卡和 microSD（TF）卡都用同一套 SD 总线，区别只是针数：大卡 9 针、小卡 8 针去掉了一个地。下面是一张 SD 卡正面的实物。"),
        img("pin_sd.png"),
        p("引脚定义（SD 卡 9 针 · 点右侧话筒读英文）"),
        t("1", "CD / DAT3", "卡检测 / 数据 3"),
        t("2", "CMD (Command)", "命令"),
        t("3", "VSS1", "地"),
        t("4", "VDD", "电源 3.3V"),
        t("5", "CLK (Clock)", "时钟"),
        t("6", "VSS2", "地"),
        t("7", "DAT0", "数据 0"),
        t("8", "DAT1", "数据 1"),
        t("9", "DAT2", "数据 2"),
        p("说明：SD 模式四根数据线并行传输，SPI 模式只用 1、2、7、5 四根；1 脚兼做卡检测，卡座里靠它判断有没有卡。microSD 没有 6 脚 VSS2，只有 8 个触点。"),
        p("现场要点：卡认不到先擦金手指，再看 4 脚 VDD 有没有 3.3V；能识别但写不进，多半是侧面写保护滑块的卡座触点坏了；SD 卡是 3.3V 器件，别直接接 5V。"),
    ],
})

ITEMS.append({
    "id": 104,
    "body": [
        p("SIM 卡是带触点的智能卡，标准大卡 6 个有效触点，手机里多用 microSIM 或 nanoSIM，触点定义完全一样。下面是一张 SIM 卡芯片面的实物。"),
        img("pin_sim.png"),
        p("引脚定义（ISO 7816 触点 · 点右侧话筒读英文）"),
        t("C1", "VCC (Power)", "电源"),
        t("C2", "RST (Reset)", "复位"),
        t("C3", "CLK (Clock)", "时钟"),
        t("C5", "GND", "地"),
        t("C6", "VPP (Programming)", "编程电压（多数不用）"),
        t("C7", "I/O (Data)", "数据输入输出"),
        p("说明：C1 供电 1.8V 或 3V，由读卡器自动识别；C3 时钟一般 3.25MHz 左右；C7 是单线双向数据。C4 和 C8 是保留脚，所以外观上看到 6 个触点就是这几根。"),
        p("现场要点：手机不认卡先擦触点，氧化层是常见原因；剪卡器剪 nanoSIM 时容易伤到 C5 地脚，剪完必须留着完整的地；SIM 卡座虚焊会导致时有时无，补焊时注意别把 C1 和 C5 连在一起。"),
    ],
})

ITEMS.append({
    "id": 105,
    "body": [
        p("IO-Link 是工业现场用的单对线通信，接口沿用 M12 A 编码 4 针，一根普通传感器线就能传参数和诊断。下面是一只 M12 IO-Link 电感式接近开关带线的实物。"),
        img("pin_iolink.png"),
        p("引脚定义（M12 A 编码 4 针 · 点右侧话筒读英文）"),
        t("1", "L + (24V supply)", "电源正（24V）"),
        t("2", "DI / DO (optional)", "数字输入输出（可空）"),
        t("3", "L - (0V supply)", "电源负（0V）"),
        t("4", "C/Q (IO-Link data)", "通信 / 开关量"),
        p("说明：1、3 是 24V 供电，4 脚 C/Q 在 IO-Link 模式下跑 230.4kbps 的串行通信，也可退回成普通开关量输出，所以同一个传感器既能当普通接近开关用，也能读参数。"),
        p("现场要点：M12 四针不能和 B 编码（电源专用）混插，A 编码才是信号口；线长按 IO-Link 规范不超过 20 米；主站不识别先量 1、3 有没有 24V，再看 4 脚有没有通信波形，屏蔽层接到 FE 端子。"),
    ],
})


def render(body):
    out = []
    for blk in body:
        if blk[0] == "p":
            out.append(blk[1])
        elif blk[0] == "img":
            out.append("img: symbols/" + blk[1])
        else:
            out.append("%s|%s|%s" % (blk[1], blk[2], blk[3]))
    return "\n".join(out)


def sql_escape(s):
    return s.replace("'", "''")


lines = []
lines.append("-- 引脚定义资料 26 条：实物图 + 双语引脚表 + 话筒")
lines.append("SET NAMES utf8mb4;")
for it in ITEMS:
    content = render(it["body"])
    lines.append("UPDATE electric_item SET content = '%s' WHERE id = %d;" % (sql_escape(content), it["id"]))

sql = "\n".join(lines) + "\n"
out_path = r"E:\工控助手\server\sql\pinout_bilingual.sql"
with open(out_path, "w", encoding="utf-8", newline="\n") as f:
    f.write(sql)

print("written:", out_path)
print("items:", len(ITEMS), "chars:", len(sql))
for it in ITEMS:
    print("  id=%d  lines=%d  chars=%d" % (it["id"], len(it["body"]), len(render(it["body"]))))
