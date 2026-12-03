# -*- coding: utf-8 -*-
"""生成 RJ-45 三张示意图：标准线缆 568B、标准线缆 568A、交叉线缆
纯 PIL 实现，环境无 numpy
输出到 client/src/static/symbols/
"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = r"E:\工控助手\client\src\static\symbols"

W, H = 640, 790
BG = (255, 255, 255)
SHELL = (198, 203, 209)
SHELL_LINE = (146, 152, 159)
PANEL = (236, 238, 242)
BLOCK = (17, 56, 62)
TEXT = (26, 35, 42)

ORANGE = (232, 118, 42)
GREEN = (47, 165, 90)
BLUE = (46, 107, 214)
BROWN = (138, 90, 52)

W_ORANGE = (ORANGE, True)
W_GREEN = (GREEN, True)
W_BLUE = (BLUE, True)
W_BROWN = (BROWN, True)

# EIA/TIA-568B
SEQ_B = [W_ORANGE, (ORANGE, False), W_GREEN, (BLUE, False), W_BLUE, (GREEN, False), W_BROWN, (BROWN, False)]
# EIA/TIA-568A：橙绿对调
SEQ_A = [W_GREEN, (GREEN, False), W_ORANGE, (BLUE, False), W_BLUE, (ORANGE, False), W_BROWN, (BROWN, False)]


def font(size, bold=True, cjk=False):
    cands = []
    if cjk:
        cands += [r"C:\Windows\Fonts\msyhbd.ttc", r"C:\Windows\Fonts\simhei.ttf"]
    cands += [r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
              r"C:\Windows\Fonts\segoeuib.ttf",
              r"C:\Windows\Fonts\msyhbd.ttc"]
    for p in cands:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_plug(d, x0, y0, x1, y1, seq):
    d.rounded_rectangle([x0, y0, x1, y1], radius=10, fill=SHELL, outline=SHELL_LINE, width=2)
    ix0, iy0, ix1, iy1 = x0 + 18, y0 + 20, x1 - 18, y0 + 258
    d.rounded_rectangle([ix0, iy0, ix1, iy1], radius=4, fill=PANEL, outline=(206, 210, 216), width=1)

    n = 8
    seg = (ix1 - ix0) / n
    for i, (col, striped) in enumerate(seq):
        cx = ix0 + seg * (i + 0.5)
        w = seg * 0.42
        d.rectangle([cx - w, iy0 + 8, cx + w, iy1 - 10], fill=col)
        if striped:
            yy = iy0 + 18
            while yy < iy1 - 20:
                d.rectangle([cx - w, yy, cx + w, yy + 8], fill=(255, 255, 255))
                yy += 32

    d.rounded_rectangle([x0 + 8, y0 + 258, x1 - 8, y0 + 320], radius=6, fill=BLOCK)
    d.rounded_rectangle([x0 + 42, y0 + 320, x1 - 42, y0 + 350], radius=4, fill=(212, 216, 221),
                        outline=(160, 166, 173), width=1)
    d.rounded_rectangle([x0 + 30, y0 + 350, x1 - 30, y1], radius=4, fill=SHELL, outline=SHELL_LINE, width=2)
    cx = (x0 + x1) / 2
    d.rounded_rectangle([cx - 34, y1 - 5, cx + 34, y1 + 110], radius=6, fill=BLOCK)


def make(title, seq_left, seq_right, footnote, out_name, tag_l=None, tag_r=None):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # 顶部中文标题
    f_title = font(34, cjk=True)
    tw = d.textlength(title, font=f_title)
    d.text(((W - tw) / 2, 34), title, font=f_title, fill=TEXT)

    p1 = (66, 168, 276, 562)
    p2 = (364, 168, 574, 562)
    draw_plug(d, *p1, seq=seq_left)
    draw_plug(d, *p2, seq=seq_right)

    f_num = font(30)
    for (x0, x1) in [(p1[0], p1[2]), (p2[0], p2[2])]:
        d.text((x0 + 12, 112), "1", font=f_num, fill=TEXT)
        d.text((x1 - 30, 112), "8", font=f_num, fill=TEXT)
        d.line([(x0 + 22, 146), (x0 + 22, 164)], fill=(150, 156, 163), width=2)
        d.line([(x1 - 16, 146), (x1 - 16, 164)], fill=(150, 156, 163), width=2)

    # 左右插头线序标注（交叉线用）
    f_tag = font(24, cjk=True)
    if tag_l:
        d.text((p1[0] + 4, 640), tag_l, font=f_tag, fill=(110, 118, 128))
    if tag_r:
        d.text((p2[2] - 4 - d.textlength(tag_r, font=f_tag), 640), tag_r, font=f_tag, fill=(110, 118, 128))

    # 底部英文脚注
    f_note = font(27)
    nw = d.textlength(footnote, font=f_note)
    d.text(((W - nw) / 2, 700), footnote, font=f_note, fill=TEXT)

    path = os.path.join(OUT_DIR, out_name)
    img.save(path)
    print("saved:", path, img.size, os.path.getsize(path), "bytes")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    make("标准线缆", SEQ_B, SEQ_B, "EIA/TIA-568B (Top View)", "rj45_568b.png")
    make("标准线缆", SEQ_A, SEQ_A, "EIA/TIA-568A (Top View)", "rj45_568a.png")
    make("交叉线缆", SEQ_A, SEQ_B, "568A \u2194 568B (Crossover, Top View)", "rj45_crossover.png",
         tag_l="568A", tag_r="568B")


if __name__ == "__main__":
    main()
