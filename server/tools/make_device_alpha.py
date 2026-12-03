# -*- coding: utf-8 -*-
"""实物元件图：把接近纯白的像素整体透明化，去掉投影灰斑；保留元件本体"""
import os
from PIL import Image

SRC = r"E:\工控助手\client\src\static\devices"
WHITE_CUT = 238  # 三通道都高于这个值视为留白


def main():
    for name in sorted(os.listdir(SRC)):
        if not name.lower().endswith(".png"):
            continue
        p = os.path.join(SRC, name)
        img = Image.open(p).convert("RGBA")
        px = img.load()
        w, h = img.size
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a and r >= WHITE_CUT and g >= WHITE_CUT and b >= WHITE_CUT:
                    px[x, y] = (255, 255, 255, 0)
        img.save(p, "PNG", optimize=True)
        alpha = img.split()[3]
        solid = sum(alpha.histogram()[16:])
        print("%s 实体占比 %.1f%%  %sKB" % (name, solid * 100.0 / (w * h), os.path.getsize(p) // 1024))


main()
