# -*- coding: utf-8 -*-
"""
生成 tabbar 图标（81x81 PNG，带透明通道）
运行：python tools/gen-tabbar-icons.py
"""
import math
import os
from PIL import Image, ImageDraw

S = 81
SS = 4  # 超采样倍数，边缘更干净
W = S * SS

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'static', 'tabbar')
NORMAL = (138, 148, 166, 255)
ACTIVE = (47, 127, 227, 255)


def px(x, y):
    return (x * W, y * W)


def new_canvas():
    img = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def draw_home(color):
    img, d = new_canvas()
    roof = [px(0.5, 0.09), px(0.92, 0.52), px(0.80, 0.52), px(0.5, 0.26),
            px(0.20, 0.52), px(0.08, 0.52)]
    d.polygon(roof, fill=color)
    d.rectangle([px(0.22, 0.46), px(0.78, 0.91)], fill=color)
    # 门（挖空）
    d.rectangle([px(0.42, 0.63), px(0.58, 0.91)], fill=(0, 0, 0, 0))
    return img


def draw_gear(color):
    img, d = new_canvas()
    teeth = 8
    r_out, r_in, r_hole = 0.44, 0.31, 0.15
    cx = cy = 0.5
    period = 2 * math.pi / teeth
    tooth_width = period * 0.46
    points = []
    for i in range(teeth):
        a0 = i * period - math.pi / 2
        # 齿顶弧：从 a0 - tw/2 到 a0 + tw/2
        for k in range(9):
            a = a0 - tooth_width / 2 + tooth_width * (k / 8)
            points.append(px(cx + r_out * math.cos(a), cy + r_out * math.sin(a)))
        # 齿根弧：从 a0 + tw/2 到 a0 + period - tw/2
        gap = period - tooth_width
        for k in range(9):
            a = a0 + tooth_width / 2 + gap * (k / 8)
            points.append(px(cx + r_in * math.cos(a), cy + r_in * math.sin(a)))
    d.polygon(points, fill=color)
    d.ellipse([px(cx - r_hole, cy - r_hole), px(cx + r_hole, cy + r_hole)], fill=(0, 0, 0, 0))
    return img


def draw_bolt(color):
    img, d = new_canvas()
    d.polygon([px(0.60, 0.05), px(0.17, 0.58), px(0.42, 0.58),
               px(0.33, 0.95), px(0.82, 0.38), px(0.55, 0.38)], fill=color)
    return img


def draw_user(color):
    img, d = new_canvas()
    d.ellipse([px(0.33, 0.11), px(0.67, 0.45)], fill=color)
    d.ellipse([px(0.15, 0.50), px(0.85, 1.12)], fill=color)
    return img


ICONS = {
    'home': draw_home,
    'gongkong': draw_gear,
    'diangong': draw_bolt,
    'mine': draw_user,
}


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for name, fn in ICONS.items():
        for suffix, color in (('', NORMAL), ('-active', ACTIVE)):
            img = fn(color)
            img = img.resize((S, S), Image.LANCZOS)
            path = os.path.join(OUT_DIR, f'{name}{suffix}.png')
            img.save(path, 'PNG')
            print('saved', path)


if __name__ == '__main__':
    main()
