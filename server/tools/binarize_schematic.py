# -*- coding: utf-8 -*-
"""把网上下载的电路图二值化成纯黑白（去浅灰底纹、半透明大字水印），再裁白边"""
import os
from PIL import Image

SRC = r"E:\工控助手\client\src\static\schemes"
THRESH = 195   # 灰度高于它的像素一律刷白
PAD = 10


def run(src_name, dst_name, cut_bottom=0):
    p = os.path.join(SRC, src_name)
    im = Image.open(p).convert("L")
    w, h = im.size
    if cut_bottom:
        im = im.crop((0, 0, w, h - cut_bottom))
        w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            px[x, y] = 0 if px[x, y] < THRESH else 255
    # 裁白边
    box = None
    for y in range(h):
        for x in range(w):
            if px[x, y] < 128:
                if box is None:
                    box = [x, y, x, y]
                else:
                    box[0] = min(box[0], x)
                    box[1] = min(box[1], y)
                    box[2] = max(box[2], x)
                    box[3] = max(box[3], y)
    if box is None:
        raise RuntimeError("图里没有黑色内容")
    l, t, r, b = box
    l = max(0, l - PAD); t = max(0, t - PAD)
    r = min(w - 1, r + PAD); b = min(h - 1, b + PAD)
    im = im.crop((l, t, r + 1, b + 1))
    out = os.path.join(SRC, dst_name)
    im.save(out, "PNG", optimize=True)
    print(dst_name, "%dx%d" % im.size, "%dKB" % (os.path.getsize(out) // 1024))


if __name__ == "__main__":
    run("raw_stardelta4.png", "sym_stardelta.png", cut_bottom=30)
