# -*- coding: utf-8 -*-
"""
生成电工分类扁平彩色 PNG 图标，落 client/src/static/electric-icons/。
风格：白底圆角浅蓝灰底、彩色线稿主体、必要处黄色闪电点缀，与参考图一致。
输出 120x120 PNG（@2x 实际画 240 再缩放，保证清晰）。
"""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'client', 'src', 'static', 'electric-icons')
os.makedirs(OUT, exist_ok=True)

S = 240  # 画布尺寸（2x）
R = 240 // 120  # 缩放系数：设计坐标 0-120


def C(hexstr):
    h = hexstr.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))


def new_canvas():
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 圆角浅底
    pad = 12 * R
    d.rounded_rectangle([pad, pad, S - pad, S - pad], radius=26 * R, fill=C('#F4F8FC'))
    return img, d


def pt(x):
    return x * R


def save(img, name):
    img = img.resize((120, 120), Image.LANCZOS)
    img.save(os.path.join(OUT, name + '.png'))


def line(d, pts, color, width=5, joint='curve'):
    d.line([(pt(x), pt(y)) for x, y in pts], fill=color, width=width * R, joint=joint)


def rect(d, box, color, width=5, radius=0, fill=None):
    d.rounded_rectangle([pt(box[0]), pt(box[1]), pt(box[2]), pt(box[3])],
                        radius=radius * R, outline=color, width=width * R, fill=fill)


def circle(d, cx, cy, r, color, width=5, fill=None):
    d.ellipse([pt(cx - r), pt(cy - r), pt(cx + r), pt(cy + r)],
              outline=color, width=width * R, fill=fill)


def bolt(d, cx, cy, color, scale=1.0):
    # 闪电多边形
    pts = [(cx + 3, cy - 12), (cx - 6, cy + 2), (cx + 1, cy + 2),
           (cx - 3, cy + 12), (cx + 7, cy - 2), (cx, cy - 2)]
    pts = [(pt(cx + (x - cx) * scale), pt(cy + (y - cy) * scale)) for x, y in pts]
    d.polygon(pts, fill=color)


# ---------- 1 弱电系统工程 青绿 ----------
def icon_weak():
    img, d = new_canvas()
    c = C('#16B39A')
    line(d, [(28, 52), (72, 40), (72, 70), (28, 64), (28, 52)], c, 5)
    circle(d, 40, 58, 6, c, fill=c)
    line(d, [(72, 44), (88, 36)], c, 4)
    line(d, [(72, 66), (88, 74)], c, 4)
    d.arc([pt(80), pt(44), pt(102), pt(72)], 300, 60, fill=c, width=4 * R)
    line(d, [(28, 64), (28, 78), (22, 78), (34, 78)], c, 4)
    save(img, 'weak-current')


# ---------- 2 家用水电施工 红 ----------
def icon_home():
    img, d = new_canvas()
    c = C('#EF4444')
    rect(d, (38, 34, 82, 74), c, 5, 10)
    line(d, [(50, 34), (50, 24)], c, 5)
    line(d, [(70, 34), (70, 24)], c, 5)
    line(d, [(60, 74), (60, 92), (48, 92), (72, 92)], c, 5)
    line(d, [(50, 52), (70, 52)], c, 4)
    line(d, [(50, 62), (70, 62)], c, 4)
    save(img, 'home-water')


# ---------- 3 家用电器维修 红 ----------
def icon_appliance():
    img, d = new_canvas()
    c = C('#E8544B')
    rect(d, (32, 30, 88, 90), c, 5, 10)
    circle(d, 60, 62, 16, c, fill=(255, 255, 255, 255))
    circle(d, 60, 62, 6, c, fill=c)
    line(d, [(44, 40), (54, 40)], c, 4)
    save(img, 'appliance')


# ---------- 4 工业电力工程 蓝 ----------
def icon_industrial():
    img, d = new_canvas()
    c = C('#2F7FE3')
    line(d, [(26, 86), (26, 54), (46, 42), (46, 54), (66, 42), (66, 54), (94, 54), (94, 86)], c, 5)
    line(d, [(26, 86), (94, 86)], c, 5)
    bolt(d, 62, 66, C('#FFC531'), 1.0)
    save(img, 'industrial')


# ---------- 5 高压电工基础 深蓝 ----------
def icon_high():
    img, d = new_canvas()
    c = C('#3E6FD6')
    rect(d, (34, 30, 86, 74), c, 5, 8)
    d.arc([pt(44), pt(48), pt(76), pt(76)], 200, 340, fill=c, width=4 * R)
    circle(d, 60, 60, 3, c, fill=c)
    line(d, [(52, 74), (48, 90)], c, 4)
    line(d, [(68, 74), (72, 90)], c, 4)
    bolt(d, 60, 44, C('#FFC531'), 0.8)
    save(img, 'high-voltage')


# ---------- 6 电子电路基础 青 ----------
def icon_circuit():
    img, d = new_canvas()
    c = C('#1FA9B8')
    rect(d, (38, 38, 82, 82), c, 5, 6)
    rect(d, (52, 52, 68, 68), c, 3, 3, fill=c)
    for x in (48, 60, 72):
        line(d, [(x, 38), (x, 28)], c, 4)
        line(d, [(x, 82), (x, 92)], c, 4)
    for y in (48, 60, 72):
        line(d, [(38, y), (28, y)], c, 4)
        line(d, [(82, y), (92, y)], c, 4)
    save(img, 'circuit')


# ---------- 7 电气部件图册 蓝 ----------
def icon_parts():
    img, d = new_canvas()
    c = C('#2F7FE3')
    rect(d, (30, 34, 90, 86), c, 5, 6)
    line(d, [(30, 46), (90, 46)], c, 4)
    line(d, [(42, 60), (58, 60)], c, 4)
    line(d, [(62, 60), (78, 60)], c, 4)
    line(d, [(42, 70), (52, 70)], c, 4)
    save(img, 'parts')


# ---------- 8 电气安全防护 橙 ----------
def icon_safety():
    img, d = new_canvas()
    c = C('#F59E0B')
    shield = [(60, 26), (88, 36), (88, 58), (88, 58), (88, 58),
              (60, 92), (32, 58), (32, 36)]
    d.polygon([(pt(x), pt(y)) for x, y in
               [(60, 26), (88, 36), (88, 58), (88, 74), (60, 92), (32, 74), (32, 36)]],
              outline=c, width=5 * R)
    bolt(d, 60, 58, c, 1.0)
    save(img, 'safety')


# ---------- 9 电缆线径公式 绿 ----------
def icon_cable():
    img, d = new_canvas()
    c = C('#18A058')
    rect(d, (32, 32, 88, 88), c, 5, 8)
    rect(d, (42, 42, 58, 58), c, 3, 3, fill=c)
    rect(d, (62, 42, 78, 58), c, 3, 3)
    rect(d, (42, 62, 58, 78), c, 3, 3)
    rect(d, (62, 62, 78, 78), c, 3, 3, fill=c)
    save(img, 'cable-size')


# ---------- 10 电机常用知识 蓝 ----------
def icon_motor():
    img, d = new_canvas()
    c = C('#2F7FE3')
    d.arc([pt(30), pt(28), pt(90), pt(72)], 180, 360, fill=c, width=5 * R)
    line(d, [(30, 38), (30, 82)], c, 5)
    line(d, [(90, 38), (90, 82)], c, 5)
    line(d, [(30, 82), (90, 82)], c, 5)
    circle(d, 60, 58, 10, c, fill=c)
    line(d, [(60, 52), (60, 64)], (255, 255, 255, 255), 3)
    line(d, [(54, 58), (66, 58)], (255, 255, 255, 255), 3)
    save(img, 'motor')


# ---------- 11 电工考试习题 绿 ----------
def icon_exam():
    img, d = new_canvas()
    c = C('#16B39A')
    rect(d, (36, 28, 84, 92), c, 5, 6)
    line(d, [(46, 42), (74, 42)], c, 4)
    line(d, [(46, 52), (66, 52)], c, 4)
    line(d, [(46, 64), (54, 72), (68, 58)], c, 5)
    save(img, 'exam')


# ---------- 12 电工技术基础 蓝（原子：中心 + 三个旋转椭圆环） ----------
def icon_basic():
    c = C('#2F7FE3')
    base = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(base)
    bd.rounded_rectangle([pt(12), pt(12), S - pt(12), S - pt(12)],
                         radius=26 * R, fill=C('#F4F8FC'))

    def ellipse_layer(angle):
        layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        ld.ellipse([pt(34), pt(49), pt(86), pt(71)], outline=c, width=4 * R)
        return layer.rotate(angle, resample=Image.BICUBIC, center=(S // 2, S // 2))

    base.alpha_composite(ellipse_layer(60))
    base.alpha_composite(ellipse_layer(-60))
    d = ImageDraw.Draw(base)
    circle(d, 60, 60, 6, c, fill=c)
    save(base, 'basic')


# ---------- 13 电工规程标准 橙 ----------
def icon_standard():
    img, d = new_canvas()
    c = C('#E8833A')
    rect(d, (34, 30, 86, 90), c, 5, 6)
    line(d, [(46, 46), (74, 46)], c, 4)
    line(d, [(46, 56), (66, 56)], c, 4)
    line(d, [(46, 66), (66, 66)], c, 4)
    star = [(70, 70), (72, 78), (80, 79), (74, 84), (76, 92),
            (70, 88), (64, 92), (66, 84), (60, 79), (68, 78)]
    d.polygon([(pt(x), pt(y)) for x, y in star], fill=c)
    save(img, 'standard')


# ---------- 14 低压电工基础 橙 ----------
def icon_low():
    img, d = new_canvas()
    c = C('#E8743B')
    rect(d, (34, 36, 86, 76), c, 5, 8)
    line(d, [(48, 36), (48, 28)], c, 5)
    line(d, [(72, 36), (72, 28)], c, 5)
    bolt(d, 60, 56, c, 1.0)
    line(d, [(46, 76), (46, 88)], c, 4)
    line(d, [(74, 76), (74, 88)], c, 4)
    save(img, 'low-voltage')


# ---------- 15 测量工具仪器 蓝 ----------
def icon_meter():
    img, d = new_canvas()
    c = C('#3E6FD6')
    rect(d, (36, 30, 84, 90), c, 5, 10)
    circle(d, 60, 50, 12, c, fill=(255, 255, 255, 255))
    line(d, [(60, 50), (66, 44)], c, 4)
    line(d, [(48, 70), (72, 70)], c, 4)
    line(d, [(48, 78), (64, 78)], c, 4)
    save(img, 'meter')


FNS = [icon_weak, icon_home, icon_appliance, icon_industrial, icon_high,
       icon_circuit, icon_parts, icon_safety, icon_cable, icon_motor,
       icon_exam, icon_basic, icon_standard, icon_low, icon_meter]

for fn in FNS:
    fn()

print('generated', len(FNS), 'PNG icons ->', OUT)
