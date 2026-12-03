# -*- coding: utf-8 -*-
"""按教材黑白画法生成各方案的标准原理图（L 上 / N 下 / 标准电气符号）"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = r"E:\工控助手\client\src\static\schemes"
FONT = r"C:\Windows\Fonts\msyh.ttc"
S = 2  # 2 倍超采样后缩小，线段不出锯齿

_fonts = {}


def font(size):
    if size not in _fonts:
        _fonts[size] = ImageFont.truetype(FONT, size * S, index=0)
    return _fonts[size]


class Canvas:
    def __init__(self, w, h):
        self.w = w
        self.h = h
        self.img = Image.new("RGB", (w * S, h * S), "#ffffff")
        self.d = ImageDraw.Draw(self.img)

    # ---------- 基本图元 ----------
    def line(self, x1, y1, x2, y2, w=2):
        self.d.line([(x1 * S, y1 * S), (x2 * S, y2 * S)], fill="#111111", width=w * S)

    def text(self, x, y, s, size=20, anchor="mm", color="#111111"):
        self.d.text((x * S, y * S), s, font=font(size), fill=color, anchor=anchor)

    def hollow(self, x, y, r=5, w=2):
        self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S],
                       outline="#111111", width=w * S)

    def solid(self, x, y, r=3):
        self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill="#111111")

    def rect(self, x1, y1, x2, y2, w=2):
        self.d.rectangle([x1 * S, y1 * S, x2 * S, y2 * S], outline="#111111", width=w * S)

    # ---------- 电气符号 ----------
    def terminal(self, x, y, name=None, side="left"):
        """进线端子：空心小圆 + 字母"""
        self.hollow(x, y, 5)
        if name:
            if side == "left":
                self.text(x - 16, y, name, 20, anchor="rm")
            else:
                self.text(x + 16, y, name, 20, anchor="lm")

    def sw_spst(self, x, y, gap=52, label=None):
        """单刀单掷开关：两个小圆圈 + 斜杆（断开状态）"""
        self.hollow(x, y, 5)
        self.hollow(x + gap, y, 5)
        self.line(x + 4, y - 2, x + gap - 4, y - 26, 2)
        if label:
            self.text(x + gap / 2, y + 24, label, 18, anchor="mm")

    def lamp(self, x, y, r=26, label="EL"):
        """灯：圆 + 两条对角交叉线"""
        self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S],
                       outline="#111111", width=2 * S)
        k = r * 0.66
        self.line(x - k, y - k, x + k, y + k, 2)
        self.line(x - k, y + k, x + k, y - k, 2)
        if label:
            self.text(x + r + 6, y + r - 2, label, 18, anchor="lm")

    def coil(self, x, y, w=76, h=30, label="KM"):
        """接触器线圈：矩形 + 标注"""
        self.rect(x, y - h / 2, x + w, y + h / 2)
        if label:
            self.text(x + w + 8, y, label, 20, anchor="lm")

    def fuse(self, x, y, w=46, h=16, label="FU"):
        self.rect(x, y - h / 2, x + w, y + h / 2, 2)
        self.line(x, y, x + w, y, 2)
        if label:
            self.text(x + w + 8, y, label, 18, anchor="lm")

    def breaker3(self, x, y, dy=64, label="QS"):
        """三极刀开关：三根斜杆"""
        for i in range(3):
            yy = y + i * dy
            self.line(x, yy, x + 46, yy - 22, 2)
            self.hollow(x, yy, 4)
        if label:
            self.text(x + 52, y - 6, label, 20, anchor="lm")

    def contact3(self, x, y, dy=64, label="KM"):
        """三对主触头：三组触点"""
        for i in range(3):
            yy = y + i * dy
            self.hollow(x, yy, 4)
            self.hollow(x + 40, yy, 4)
            self.line(x + 30, yy, x + 34, yy - 18, 2)
        if label:
            self.text(x + 46, y + dy - 6, label, 20, anchor="lm")

    def motor(self, x, y, r=52, label="M"):
        self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S],
                       outline="#111111", width=2 * S)
        self.text(x, y - 8, label, 26, anchor="mm")
        self.text(x, y + 26, "3~", 18, anchor="mm")

    def pushbutton(self, x, y, label="SB", no=True):
        """按钮：触点 + 横杠（常开画法）"""
        self.hollow(x, y, 5)
        self.hollow(x + 44, y, 5)
        self.line(x + 4, y - 2, x + 26, y - 18, 2)
        self.line(x + 20, y - 26, x + 60, y - 26, 2)
        if label:
            self.text(x + 62, y - 26, label, 18, anchor="lm")

    def dashed(self, x1, y1, x2, y2, w=2, dash=14, gap=9):
        """虚线（三极联动示意）"""
        import math
        dx, dy = x2 - x1, y2 - y1
        n = int(math.hypot(dx, dy) // (dash + gap)) + 1
        ux, uy = dx / (n * (dash + gap)), dy / (n * (dash + gap))
        for i in range(n):
            ax, ay = x1 + ux * i * (dash + gap), y1 + uy * i * (dash + gap)
            self.line(ax, ay, ax + ux * dash, ay + uy * dash, w)

    def save(self, name):
        self.img = self.img.resize((self.w, self.h), Image.LANCZOS)
        path = os.path.join(OUT, name)
        self.img.save(path, "PNG", optimize=True)
        try:
            size = os.path.getsize(path) // 1024
        except OSError:
            size = -1
        print("%s  %dx%d  %sKB" % (name, self.w, self.h, size))


# ---------------------------------------------------------------- 一灯单控
def draw_single():
    c = Canvas(900, 600)
    c.text(450, 96, "一灯单控原理图", 30, anchor="mm")
    # L 线
    c.terminal(90, 250, "L")
    c.line(90, 250, 430, 250)
    c.sw_spst(430, 250, 56)
    c.line(486, 250, 800, 250)
    c.line(800, 250, 800, 500)
    # N 线
    c.terminal(90, 500, "N")
    c.line(90, 500, 374, 500)
    c.lamp(400, 500, 26)
    c.line(426, 500, 800, 500)
    c.save("sym_single.png")


# ---------------------------------------------------------------- 一灯双控
def draw_double():
    c = Canvas(900, 620)
    c.text(450, 92, "一灯双控原理图", 30, anchor="mm")
    c.terminal(80, 300, "L")
    c.line(80, 300, 284, 300)
    # SA1：公共 L + 两个静触点 L1 / L2
    c.hollow(288, 300, 5)
    c.line(292, 300, 348, 258, 2)
    c.hollow(354, 258, 5)
    c.hollow(354, 342, 5)
    c.text(300, 372, "SA1", 20, anchor="mm")
    # 联络线 L1 / L2
    c.line(354, 258, 636, 258)
    c.line(354, 342, 636, 342)
    # SA2
    c.hollow(640, 258, 5)
    c.hollow(640, 342, 5)
    c.hollow(700, 300, 5)
    c.line(696, 300, 646, 258, 2)
    c.text(668, 372, "SA2", 20, anchor="mm")
    # 灯 + N
    c.line(700, 300, 810, 300)
    c.line(810, 300, 810, 500)
    c.terminal(80, 500, "N")
    c.line(80, 500, 736, 500)
    c.lamp(760, 500, 24)
    c.line(784, 500, 810, 500)
    c.save("sym_double.png")


# ---------------------------------------------------------------- 五孔插座
def draw_socket():
    c = Canvas(900, 560)
    c.text(450, 92, "五孔插座接线原理图", 30, anchor="mm")
    c.terminal(90, 230, "L")
    c.terminal(90, 320, "N")
    c.terminal(90, 410, "PE")
    c.line(90, 230, 300, 230)
    c.line(90, 320, 300, 320)
    c.line(90, 410, 300, 410)
    # 插座本体
    c.rect(300, 190, 660, 470, 2)
    c.hollow(322, 230, 5)
    c.hollow(322, 320, 5)
    c.hollow(322, 410, 5)
    c.text(350, 230, "L", 22, anchor="lm")
    c.text(350, 320, "N", 22, anchor="lm")
    c.text(350, 410, "PE", 22, anchor="lm")
    # 面板示意：两孔 + 三孔
    c.d.hook = None
    c.hollow(470, 268, 9, 2)
    c.hollow(540, 268, 9, 2)
    c.line(500, 300, 526, 300, 3)
    c.hollow(470, 380, 9, 2)
    c.hollow(540, 380, 9, 2)
    c.line(505, 372, 505, 400, 3)
    c.save("sym_socket.png")


# ---------------------------------------------------------------- 漏电保护器
def draw_rcd():
    c = Canvas(900, 600)
    c.text(450, 92, "漏电保护器接线原理图", 30, anchor="mm")
    c.terminal(80, 270, "L")
    c.terminal(80, 350, "N")
    c.line(80, 270, 270, 270)
    c.line(80, 350, 270, 350)
    # 2P 漏保本体
    c.rect(270, 210, 520, 420, 2)
    c.text(395, 392, "2P 漏保", 20, anchor="mm")
    # 内部双刀
    c.hollow(300, 270, 5)
    c.hollow(370, 270, 5)
    c.line(304, 268, 356, 248, 2)
    c.hollow(300, 350, 5)
    c.hollow(370, 350, 5)
    c.line(304, 348, 356, 328, 2)
    # 出线
    c.line(370, 270, 786, 270)
    c.line(370, 350, 640, 350)
    c.line(786, 270, 786, 520)
    c.line(640, 350, 640, 520)
    c.line(640, 520, 734, 520)
    c.lamp(760, 520, 26)
    c.save("sym_rcd.png")


# ---------------------------------------------------------------- 单相电表
def draw_meter():
    c = Canvas(900, 580)
    c.text(450, 92, "单相电表接线原理图", 30, anchor="mm")
    c.terminal(80, 250, "L")
    c.terminal(80, 340, "N")
    c.rect(280, 200, 600, 400, 2)
    c.text(440, 232, "单相电表", 20, anchor="mm")
    # 表内四个端子：进 L/N、出 L/N
    c.line(80, 250, 300, 250)
    c.line(80, 340, 300, 340)
    c.hollow(300, 250, 6)
    c.hollow(300, 340, 6)
    c.hollow(580, 250, 6)
    c.hollow(580, 340, 6)
    c.line(306, 250, 574, 250)
    c.line(306, 340, 574, 340)
    c.text(300, 282, "进", 15, anchor="mm")
    c.text(580, 282, "出", 15, anchor="mm")
    # 出线
    c.line(580, 250, 786, 250)
    c.line(580, 340, 700, 340)
    c.line(786, 250, 786, 470)
    c.line(700, 340, 700, 470)
    c.line(700, 470, 736, 470)
    c.lamp(760, 470, 24)
    c.save("sym_meter.png")


# ---------------------------------------------------------------- 三相电机直接启动
def draw_motor():
    c = Canvas(900, 640)
    c.text(450, 92, "三相电机直接启动原理图", 30, anchor="mm")
    xs = [220, 310, 400]
    names = ["L1", "L2", "L3"]
    for x, n in zip(xs, names):
        c.text(x, 140, n, 24, anchor="mm")
        c.hollow(x, 168, 5)
        c.line(x, 168, x, 196)
        # QS 刀
        c.hollow(x, 196, 4)
        c.line(x, 196, x + 40, 176, 2)
        c.hollow(x + 46, 196, 4)
        c.line(x + 46, 196, x + 46, 236)
        # FU
        c.rect(x + 36, 240, x + 56, 274, 2)
        c.line(x + 46, 236, x + 46, 240)
        c.line(x + 46, 274, x + 46, 340)
    c.text(452, 178, "QS", 20, anchor="lm")
    c.text(206, 300, "FU", 20, anchor="rm")
    # 电机
    c.motor(310, 470, 58)
    c.line(310, 340, 310, 412)
    c.line(220, 340, 220, 400)
    c.line(220, 400, 268, 436)
    c.line(400, 340, 400, 400)
    c.line(400, 400, 352, 436)
    c.save("sym_motor.png")


# ---------------------------------------------------------------- 一开两灯
def draw_two_lamp():
    c = Canvas(900, 600)
    c.text(450, 92, "一开控制两盏灯原理图", 30, anchor="mm")
    c.terminal(80, 250, "L")
    c.line(80, 250, 424, 250)
    c.sw_spst(424, 250, 56)
    c.line(480, 250, 590, 250)
    c.line(590, 250, 590, 440)
    # 上支路
    c.line(590, 250, 636, 250)
    c.lamp(660, 250, 24, "EL1")
    c.line(684, 250, 770, 250)
    # 下支路
    c.line(590, 440, 636, 440)
    c.lamp(660, 440, 24, "EL2")
    c.line(684, 440, 770, 440)
    c.line(770, 250, 770, 440)
    c.line(770, 440, 770, 520)
    c.terminal(80, 520, "N")
    c.line(80, 520, 770, 520)
    c.save("sym_two_lamp.png")


# ---------------------------------------------------------------- 顺序联锁
def draw_sequence():
    c = Canvas(900, 700)
    c.text(450, 92, "两台电机顺序启动原理图", 30, anchor="mm")
    # 左：主电路（两台电机）
    for i, ox in enumerate([160, 340]):
        c.text(ox, 150, "L1  L2  L3", 16, anchor="mm")
        c.rect(ox - 58, 172, ox + 58, 222, 2)
        c.text(ox, 197, "QS" + str(i + 1), 17, anchor="mm")
        c.rect(ox - 58, 242, ox + 58, 292, 2)
        c.text(ox, 267, "FU" + str(i + 1), 17, anchor="mm")
        c.rect(ox - 58, 312, ox + 58, 362, 2)
        c.text(ox, 337, "KM" + str(i + 1), 17, anchor="mm")
        c.line(ox, 362, ox, 430)
        c.motor(ox, 492, 52, "M" + str(i + 1))
    # 右：控制电路（KM1 常开串在 KM2 启动回路里）
    c.line(470, 190, 750, 190)
    c.line(470, 640, 750, 640)
    c.line(750, 190, 750, 228)
    c.rect(714, 228, 786, 268, 2)
    c.text(700, 248, "FU3", 16, anchor="rm")
    c.line(750, 268, 750, 330)
    # SB1 停止按钮
    c.hollow(750, 330, 5)
    c.hollow(750, 374, 5)
    c.line(750, 325, 750, 312, 2)
    c.line(736, 312, 764, 312, 2)
    c.text(700, 352, "SB1 停止", 15, anchor="rm")
    c.line(750, 374, 750, 430)
    # KM1 常开辅助触点
    c.hollow(750, 430, 5)
    c.hollow(750, 474, 5)
    c.line(754, 432, 776, 450, 2)
    c.text(700, 452, "KM1 常开", 15, anchor="rm")
    c.line(750, 474, 750, 520)
    # SB2 启动按钮
    c.hollow(750, 520, 5)
    c.hollow(750, 564, 5)
    c.line(750, 515, 750, 502, 2)
    c.line(736, 502, 764, 502, 2)
    c.text(700, 542, "SB2 启动", 15, anchor="rm")
    c.line(750, 564, 750, 592)
    c.rect(714, 592, 786, 632, 2)
    c.line(750, 632, 750, 640)
    c.text(796, 612, "KM2", 16, anchor="lm")
    c.save("sym_sequence.png")


# ---------------------------------------------------------------- 多控（三控 / 四控）
def _dpdt(c, x, y):
    """双控开关：公共端在左，两个静触点在右。"""
    c.hollow(x, y, 5)
    c.hollow(x + 56, y - 42, 5)
    c.hollow(x + 56, y + 42, 5)
    c.line(x + 4, y - 2, x + 52, y - 38, 2)


def _cross(c, x, y):
    """中间交叉开关（双刀双掷）。"""
    c.hollow(x, y - 42, 5)
    c.hollow(x, y + 42, 5)
    c.hollow(x + 76, y - 42, 5)
    c.hollow(x + 76, y + 42, 5)
    c.line(x + 4, y - 42, x + 72, y + 42, 2)
    c.line(x + 4, y + 42, x + 72, y - 42, 2)


def draw_multi(n_mid, out, title):
    gap = 56
    total = 46 + 56 + gap + n_mid * (76 + gap) + 56 + 60 + 24 + 96
    W = total + 140
    H = 520
    c = Canvas(W, H)
    c.text(W // 2, 80, title, 28, anchor="mm")
    y = 290
    x = 70
    c.terminal(x, y, "L")
    c.line(x, y, x + 46, y)
    x += 46
    _dpdt(c, x, y)
    cx = x + 56
    x = cx + gap
    for _ in range(n_mid):
        c.line(cx, y - 42, x, y - 42)
        c.line(cx, y + 42, x, y + 42)
        _cross(c, x, y)
        cx = x + 76
        x = cx + gap
    c.line(cx, y - 42, x, y - 42)
    c.line(cx, y + 42, x, y + 42)
    c.hollow(x, y - 42, 5)
    c.hollow(x, y + 42, 5)
    c.hollow(x + 56, y, 5)
    c.line(x + 4, y - 38, x + 52, y - 2, 2)
    px = x + 56
    c.line(px, y, px + 56, y)
    lx = px + 56 + 24
    c.lamp(lx, y, 24)
    c.text(lx + 28, y + 32, "EL", 16, anchor="lm")
    c.line(lx + 24, y, lx + 96, y)
    c.line(lx + 96, y, lx + 96, H - 90)
    c.terminal(70, H - 90, "N")
    c.line(70, H - 90, lx + 96, H - 90)
    c.save(out)


def draw_twin():
    c = Canvas(900, 620)
    c.text(450, 88, "双开双控两盏灯原理图", 28, anchor="mm")
    c.terminal(80, 250, "L")
    c.line(80, 250, 130, 250)
    _dpdt(c, 130, 250)
    c.line(186, 208, 300, 208)
    c.line(186, 292, 300, 292)
    c.hollow(300, 208, 5)
    c.hollow(300, 292, 5)
    c.hollow(356, 250, 5)
    c.line(304, 212, 352, 246, 2)
    c.line(356, 250, 420, 250)
    c.lamp(444, 250, 22, "EL1")
    c.line(466, 250, 520, 250)
    # 第二组
    c.line(80, 470, 130, 470)
    c.terminal(80, 470, "L")
    _dpdt(c, 130, 470)
    c.line(186, 428, 300, 428)
    c.line(186, 512, 300, 512)
    c.hollow(300, 428, 5)
    c.hollow(300, 512, 5)
    c.hollow(356, 470, 5)
    c.line(304, 432, 352, 466, 2)
    c.line(356, 470, 420, 470)
    c.lamp(444, 470, 22, "EL2")
    c.line(466, 470, 520, 470)
    # 两根回零线
    c.line(520, 250, 620, 250)
    c.line(620, 250, 620, 470)
    c.line(520, 470, 620, 470)
    c.line(620, 470, 620, 560)
    c.terminal(80, 560, "N")
    c.line(80, 560, 620, 560)
    c.save("sym_twin.png")


# ---------------------------------------------------------------- 工业：三相机组主电路
XS = (130, 190, 250)


def main3(c, km="KM", my=625):
    for i, x in enumerate(XS):
        c.text(x, 116, "L%d" % (i + 1), 20, anchor="mm")
        c.hollow(x, 142, 5)
        c.line(x, 147, x, 170)
    # QS 三极
    for x in XS:
        c.hollow(x, 170, 4)
        c.hollow(x, 214, 4)
        c.line(x, 210, x + 32, 176, 2)
    c.dashed(XS[0], 170, XS[2], 170)
    c.text(XS[2] + 40, 170, "QS", 20, anchor="lm")
    # FU1
    for x in XS:
        c.line(x, 214, x, 250)
        c.rect(x - 11, 250, x + 11, 286)
        c.line(x, 286, x, 322)
    c.text(XS[2] + 20, 268, "FU1", 18, anchor="lm")
    # 主触头
    for x in XS:
        c.hollow(x, 322, 4)
        c.hollow(x, 366, 4)
        c.line(x, 362, x + 32, 328, 2)
    c.dashed(XS[0], 322, XS[2], 322)
    c.text(XS[2] + 40, 344, km, 20, anchor="lm")
    # FR 热继
    for x in XS:
        c.line(x, 366, x, 430)
    c.rect(XS[0] - 26, 430, XS[2] + 26, 478)
    for x in XS:
        c.rect(x - 8, 444, x + 8, 464)
        c.line(x, 430, x, 444)
        c.line(x, 464, x, 478)
    c.text(XS[2] + 34, 454, "FR", 18, anchor="lm")
    # 到电机
    cx = XS[1]
    for x in XS:
        c.line(x, 478, x, 545)
    c.line(XS[0], 545, cx - 28, my - 22)
    c.line(XS[2], 545, cx + 28, my - 22)
    c.line(cx, 545, cx, my - 54)
    c.motor(cx, my, 54)


def ctrl_frame(c):
    """控制回路取两根相线：L1 上端、L2 下端"""
    c.line(XS[0], 300, 560, 300)
    c.line(XS[1], 395, 470, 395)
    c.line(470, 395, 470, 720)
    c.line(470, 720, 560, 720)


def c_btn(c, x, y, label, closed=False):
    """按钮触点：closed=True 画常闭"""
    c.hollow(x, y, 5)
    c.hollow(x, y + 44, 5)
    c.line(x, y + 5, x, y + 39, 2)
    c.line(x - 16, y - 16, x + 16, y - 16, 2)
    c.text(x - 24, y + 22, label, 15, anchor="rm")


def c_no(c, x, y, label):
    """常开触点"""
    c.hollow(x, y, 5)
    c.hollow(x, y + 44, 5)
    c.line(x + 4, y + 2, x + 22, y + 20, 2)
    c.text(x - 12, y + 22, label, 15, anchor="rm")


def draw_jog2():
    c = Canvas(760, 780)
    c.text(380, 78, "点动控制原理图", 28, anchor="mm")
    main3(c, my=630)
    ctrl_frame(c)
    # FU2
    c.rect(534, 306, 586, 342)
    c.line(560, 300, 560, 342)
    c.text(596, 324, "FU2", 16, anchor="lm")
    c.line(560, 342, 560, 452)
    c_btn(c, 560, 452, "SB", closed=False)
    c.line(560, 496, 560, 590)
    c.rect(520, 590, 600, 630)
    c.text(608, 610, "KM", 18, anchor="lm")
    c.line(560, 630, 560, 720)
    c.save("sym_i_jog.png")


def draw_selflock2():
    c = Canvas(780, 800)
    c.text(390, 78, "自锁控制原理图", 28, anchor="mm")
    main3(c, my=650)
    ctrl_frame(c)
    c.rect(534, 306, 586, 342)
    c.line(560, 300, 560, 342)
    c.text(596, 324, "FU2", 16, anchor="lm")
    c.line(560, 342, 560, 380)
    c_btn(c, 560, 380, "FR", closed=True)
    c.line(560, 424, 560, 452)
    c_btn(c, 560, 452, "SB1", closed=True)
    c.line(560, 496, 560, 520)
    c_btn(c, 560, 520, "SB2", closed=False)
    c.line(560, 564, 560, 640)
    # KM 自锁并联
    c.line(560, 500, 680, 500)
    c.line(680, 500, 680, 540)
    c_no(c, 680, 540, "")
    c.line(680, 584, 680, 640)
    c.line(680, 640, 560, 640)
    c.text(700, 562, "KM", 15, anchor="lm")
    c.rect(520, 640, 600, 680)
    c.text(608, 660, "KM", 18, anchor="lm")
    c.line(560, 680, 560, 720)
    c.save("sym_i_selflock.png")


def draw_interlock2():
    c = Canvas(860, 850)
    c.text(430, 78, "按钮互锁正反转原理图", 28, anchor="mm")
    main3(c, km="KM1 KM2", my=640)
    # 取电
    c.line(XS[0], 300, 620, 300)
    c.line(XS[1], 395, 470, 395)
    c.line(470, 395, 470, 770)
    c.rect(594, 306, 646, 342)
    c.line(620, 300, 620, 342)
    c.text(656, 324, "FU2", 16, anchor="lm")
    c.line(620, 342, 620, 380)
    c_btn(c, 620, 380, "FR", closed=True)
    c.line(620, 424, 620, 470)
    c_btn(c, 620, 470, "SB1", closed=True)
    # 分两支
    c.line(620, 514, 620, 546)
    c.line(500, 546, 740, 546)
    # 左支：正转
    c.line(500, 546, 500, 580)
    c_btn(c, 500, 580, "SB2", closed=False)
    c.line(500, 624, 500, 656)
    c_no(c, 500, 656, "")
    c.text(430, 674, "KM2", 14, anchor="rm")
    c.line(500, 700, 500, 710)
    c.rect(462, 710, 538, 750)
    c.text(546, 730, "KM1", 16, anchor="lm")
    c.line(500, 750, 500, 770)
    # 右支：反转
    c.line(740, 546, 740, 580)
    c_btn(c, 740, 580, "SB3", closed=False)
    c.line(740, 624, 740, 656)
    c_no(c, 740, 656, "")
    c.text(776, 674, "KM1", 14, anchor="lm")
    c.line(740, 700, 740, 710)
    c.rect(702, 710, 778, 750)
    c.text(786, 730, "KM2", 16, anchor="lm")
    c.line(740, 750, 740, 770)
    # 下母线
    c.line(470, 770, 740, 770)
    c.save("sym_i_interlock.png")

def _btn3(c, x, y, label="", closed=False):
    """按钮/触点：closed=True 画常闭（两触点直接连通），False 画常开（斜线断开）"""
    c.hollow(x, y, 5)
    c.hollow(x, y + 44, 5)
    if closed:
        c.line(x, y + 5, x, y + 39, 2)
    else:
        c.line(x + 4, y + 4, x + 18, y + 22, 2)
    c.line(x - 16, y - 8, x + 16, y - 8, 2)
    if label:
        c.text(x - 30, y + 22, label, 14, anchor="rm")


def draw_interlock3():
    """正反转互锁（与画布接法严格对应）：
    L1 → KM2 常闭 21-22 → SB2 启动 → KM1 线圈，并用 KM1 的 13-14 自锁；
    反向对称；各线圈 A2 回零线。"""
    c = Canvas(900, 900)
    c.text(450, 70, "正反转互锁原理图", 28, anchor="mm")
    main3(c, km="KM1 KM2", my=660)
    # 控制回路取电：L1 取相、L2 回流
    c.line(XS[0], 300, 640, 300)
    c.line(XS[1], 395, 450, 395)
    c.line(450, 395, 450, 820)
    c.line(450, 820, 790, 820)
    # FU2 控制回路熔断器
    c.rect(614, 306, 666, 342)
    c.line(640, 300, 640, 342)
    c.text(676, 324, "FU2", 16, anchor="lm")
    c.line(640, 342, 640, 366)
    # FR 热继电器常闭
    _btn3(c, 640, 366, "FR", closed=True)
    c.line(640, 410, 640, 440)
    # SB1 停止按钮（常闭）
    _btn3(c, 640, 440, "SB1", closed=True)
    c.line(640, 484, 640, 520)
    # 分支母线
    c.line(540, 520, 730, 520)

    # ---- 左支：正转，先串 KM2 的常闭 21-22 ----
    c.line(540, 520, 540, 546)
    _btn3(c, 540, 546, "", closed=True)
    c.text(516, 550, "KM2", 13, anchor="rm")
    c.text(516, 570, "21-22", 12, anchor="rm")
    c.line(540, 590, 540, 620)
    _btn3(c, 540, 620, "SB2", closed=False)
    c.line(540, 664, 540, 700)
    c.rect(502, 700, 578, 740)
    c.text(586, 720, "KM1", 16, anchor="lm")
    c.line(540, 740, 540, 820)
    # KM1 自锁：13-14 并联在 SB2 两端
    c.line(540, 618, 606, 618)
    c_no(c, 606, 618, "")
    c.line(606, 662, 540, 662)
    c.text(626, 626, "KM1", 11, anchor="lm")
    c.text(626, 642, "13-14", 11, anchor="lm")

    # ---- 右支：反转，先串 KM1 的常闭 21-22 ----
    c.line(730, 520, 730, 546)
    _btn3(c, 730, 546, "", closed=True)
    c.text(706, 550, "KM1", 13, anchor="rm")
    c.text(706, 570, "21-22", 12, anchor="rm")
    c.line(730, 590, 730, 620)
    _btn3(c, 730, 620, "SB3", closed=False)
    c.line(730, 664, 730, 700)
    c.rect(692, 700, 768, 740)
    c.text(776, 720, "KM2", 16, anchor="lm")
    c.line(730, 740, 730, 820)
    # KM2 自锁：13-14 并联在 SB3 两端
    c.line(730, 618, 790, 618)
    c_no(c, 790, 618, "")
    c.line(790, 662, 730, 662)
    c.text(810, 626, "KM2", 11, anchor="lm")
    c.text(810, 642, "13-14", 11, anchor="lm")
    c.save("sym_i_interlock.png")


def draw_stardelta3():
    """星三角降压启动（与画布接法严格对应）：
    KM1 主接触器带 13-14 自锁；KT 线圈与 KM1 并联；
    KT 延时断开常闭 15-16 供 KM2（星），延时闭合常开 17-18 供 KM3（三角）。"""
    c = Canvas(1050, 940)
    c.text(500, 70, "星三角降压启动原理图", 28, anchor="mm")
    main3(c, km="KM1 KM2 KM3", my=680)
    # 取电与回流
    c.line(XS[0], 300, 560, 300)
    c.line(XS[1], 395, 460, 395)
    c.line(460, 395, 460, 880)
    c.line(460, 880, 980, 880)
    # FU2
    c.rect(534, 306, 586, 342)
    c.line(560, 300, 560, 342)
    c.text(596, 324, "FU2", 16, anchor="lm")
    c.line(560, 342, 560, 366)
    # FR 常闭
    _btn3(c, 560, 366, "FR", closed=True)
    c.line(560, 410, 560, 440)
    # SB1 停止（常闭）
    _btn3(c, 560, 440, "SB1", closed=True)
    c.line(560, 484, 560, 500)
    # 节点：SB2 与 KM1 自锁并联的起点
    c.line(560, 500, 560, 520)
    _btn3(c, 560, 520, "SB2", closed=False)
    c.line(560, 564, 560, 600)
    # KM1 自锁：13-14 与 SB2 并联
    c.line(560, 500, 640, 500)
    c_no(c, 640, 500, "")
    c.line(640, 544, 640, 600)
    c.text(640, 478, "KM1 13-14", 11, anchor="mm")
    # 四条并联支路的母线
    c.line(560, 600, 980, 600)

    # 支路1：KM1 主接触器线圈
    c.line(690, 600, 690, 740)
    c.rect(660, 740, 720, 780)
    c.text(690, 760, "KM1", 11, anchor="mm")
    c.line(690, 780, 690, 880)
    # 支路2：KT 时间继电器线圈（与 KM1 并联，同时得电开始计时）
    c.line(785, 600, 785, 740)
    c.rect(755, 740, 815, 780)
    c.text(785, 760, "KT", 11, anchor="mm")
    c.line(785, 780, 785, 880)
    # 支路3：串 KT 延时断开常闭 15-16 → KM2（星形）
    c.line(880, 600, 880, 660)
    _btn3(c, 880, 660, "", closed=True)
    c.text(880, 628, "KT 15-16", 11, anchor="mm")
    c.line(880, 704, 880, 740)
    c.rect(850, 740, 910, 780)
    c.text(880, 760, "KM2", 11, anchor="mm")
    c.line(880, 780, 880, 880)
    # 支路4：串 KT 延时闭合常开 17-18 → KM3（三角形）
    c.line(980, 600, 980, 660)
    _btn3(c, 980, 660, "", closed=False)
    c.text(980, 628, "KT 17-18", 11, anchor="mm")
    c.line(980, 704, 980, 740)
    c.rect(950, 740, 1010, 780)
    c.text(980, 760, "KM3", 11, anchor="mm")
    c.line(980, 780, 980, 880)
    c.solid(560, 500)
    c.solid(560, 600)
    c.save("sym_stardelta.png")


if __name__ == "__main__":
    draw_single()
    draw_double()
    draw_socket()
    draw_rcd()
    draw_meter()
    draw_motor()
    draw_two_lamp()
    draw_sequence()
    draw_multi(1, "sym_three.png", "一灯三控原理图")
    draw_multi(2, "sym_four.png", "一灯四控原理图")
    draw_twin()
    draw_jog2()
    draw_selflock2()
    draw_interlock3()
    draw_stardelta3()
