# -*- coding: utf-8 -*-
"""把实物元件图裁掉白边并压到统一尺寸，供接线画布使用"""
import os
from PIL import Image

SRC = r"E:\工控助手\client\src\static\devices"
MAX_SIDE = 520
PAD = 8
TOL = 246  # 高于这个灰度算背景白


def trim(img):
    g = img.convert("L")
    w, h = g.size
    px = g.load()
    left, top, right, bottom = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            if px[x, y] < TOL:
                if x < left:
                    left = x
                if x > right:
                    right = x
                if y < top:
                    top = y
                if y > bottom:
                    bottom = y
    if right <= left or bottom <= top:
        return img
    left = max(0, left - PAD)
    top = max(0, top - PAD)
    right = min(w, right + PAD)
    bottom = min(h, bottom + PAD)
    return img.crop((left, top, right, bottom))


def main():
    for name in sorted(os.listdir(SRC)):
        if not name.lower().endswith(".png"):
            continue
        p = os.path.join(SRC, name)
        img = Image.open(p).convert("RGBA")
        img = trim(img)
        w, h = img.size
        scale = MAX_SIDE / float(max(w, h))
        if scale < 1:
            img = img.resize((int(w * scale), int(h * scale)), Image.LANCZOS)
        # 白底转成真白，避免和画布底色出现色差
        px = img.load()
        ww, hh = img.size
        for y in range(hh):
            for x in range(ww):
                r, g, b, a = px[x, y]
                if r >= TOL and g >= TOL and b >= TOL:
                    px[x, y] = (255, 255, 255, 255)
        img.save(p, "PNG", optimize=True)
        print("%s -> %sx%s %sKB" % (name, img.size[0], img.size[1], os.path.getsize(p) // 1024))


main()
