# -*- coding: utf-8 -*-
"""生成 PoE 以太网引脚示意图：两个 RJ-45 水晶头 + 1~8 脚标号 + IEEE 802.3af 标注
纯 PIL 实现，环境无 numpy
输出：client/src/static/symbols/poe_rj45_pinout.png
"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = r"E:\工控助手\client\src\static\symbols\poe_rj45_pinout.png"

W, H = 640, 820
BG = (255, 255, 255)

SHELL = (198, 203, 209)
SHELL_LINE = (146, 152, 159)
PANEL = (236, 238, 242)
BLOCK = (17, 56, 62)          # 压线块 / 线缆深青
TEXT = (26, 35, 42)

# T568B 线序
PAIRS = [
    (245, 166, 107),   # 1 橙白
    (232, 118, 42),    # 2 橙
    (143, 207, 155),   # 3 绿白
    (46, 107, 214),    # 4 蓝
    (143, 179, 232),   # 5 蓝白
    (47, 165, 90),     # 6 绿
    (201, 169, 143),   # 7 棕白
    (138, 90, 52),     # 8 棕
]


def font(size, bold=True):
    cands = [
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\msyhbd.ttc",
    ]
    for p in cands:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_plug(d, x0, y0, x1, y1):
    """画一个 RJ-45 水晶头正面"""
    # 外壳
    d.rounded_rectangle([x0, y0, x1, y1], radius=10, fill=SHELL, outline=SHELL_LINE, width=2)
    # 内面板
    ix0, iy0, ix1, iy1 = x0 + 18, y0 + 20, x1 - 18, y0 + 258
    d.rounded_rectangle([ix0, iy0, ix1, iy1], radius=4, fill=PANEL, outline=(206, 210, 216), width=1)
    # 8 根线
    n = 8
    seg = (ix1 - ix0) / n
    for i, col in enumerate(PAIRS):
        cx = ix0 + seg * (i + 0.5)
        w = seg * 0.42
        d.rectangle([cx - w, iy0 + 10, cx + w, iy1 - 12], fill=col)
    # 压线块
    d.rounded_rectangle([x0 + 8, y0 + 258, x1 - 8, y0 + 320], radius=6, fill=BLOCK)
    # 金属夹
    d.rounded_rectangle([x0 + 42, y0 + 320, x1 - 42, y0 + 350], radius=4, fill=(212, 216, 221),
                        outline=(160, 166, 173), width=1)
    # 尾部外壳
    d.rounded_rectangle([x0 + 30, y0 + 350, x1 - 30, y1], radius=4, fill=SHELL, outline=SHELL_LINE, width=2)
    # 线缆
    cx = (x0 + x1) / 2
    d.rounded_rectangle([cx - 34, y1 - 4, cx + 34, y1 + 118], radius=6, fill=BLOCK)


def main():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # 两个插头
    p1 = (66, 118, 276, 512)
    p2 = (364, 118, 574, 512)
    draw_plug(d, *p1)
    draw_plug(d, *p2)

    # 顶部 1 / 8 标注
    f_num = font(30)
    f_small = font(20, bold=False)
    for (x0, x1) in [(p1[0], p1[2]), (p2[0], p2[2])]:
        d.text((x0 + 12, 62), "1", font=f_num, fill=TEXT)
        d.text((x1 - 30, 62), "8", font=f_num, fill=TEXT)
        # 引线
        d.line([(x0 + 22, 96), (x0 + 22, 114)], fill=(150, 156, 163), width=2)
        d.line([(x1 - 16, 96), (x1 - 16, 114)], fill=(150, 156, 163), width=2)

    # 底部说明
    caption = "IEEE 802.3af using data pairs"
    f_cap = font(28)
    tw = d.textlength(caption, font=f_cap)
    d.text(((W - tw) / 2, 700), caption, font=f_cap, fill=TEXT)

    # 小字注释
    note = "Pin 1-2 / 3-6 : data pairs    Pin 4-5 / 7-8 : DC"
    f_note = font(21, bold=False)
    nw = d.textlength(note, font=f_note)
    d.text(((W - nw) / 2, 752), note, font=f_note, fill=(110, 118, 128))

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.save(OUT)
    print("saved:", OUT, img.size, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()
