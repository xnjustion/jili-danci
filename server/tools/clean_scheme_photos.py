# -*- coding: utf-8 -*-
"""把网上找来的标准电路原理图裁白边、去水印带，输出成前端可直接用的图"""
import os
from PIL import Image

SRC = r"E:\工控助手\client\src\static\schemes"

# 源文件 -> (目标文件名, 底部裁掉像素, 顶部裁掉像素)
SPEC = [
    ("raw_single.png", "sym_single.png", 16, 0),
    ("raw_double.png", "sym_double.png", 0, 0),
    ("raw_jog.png", "sym_jog.png", 0, 0),
    ("raw_selflock.png", "sym_selflock.png", 0, 0),
    ("raw_interlock.png", "sym_interlock.png", 0, 0),
    ("raw_stardelta.png", "sym_stardelta.png", 0, 0),
    ("raw_socket.png", "sym_socket.png", 0, 0),
]

TOL = 246


def trim(img):
    """裁掉四周接近白的留白"""
    w, h = img.size
    px = img.load()

    def near_white(p):
        return p[0] >= TOL and p[1] >= TOL and p[2] >= TOL

    top = 0
    while top < h and all(near_white(px[x, top]) for x in range(0, w, 3)):
        top += 1
    bottom = h - 1
    while bottom > top and all(near_white(px[x, bottom]) for x in range(0, w, 3)):
        bottom -= 1
    left = 0
    while left < w and all(near_white(px[left, y]) for y in range(top, bottom, 3)):
        left += 1
    right = w - 1
    while right > left and all(near_white(px[right, y]) for y in range(top, bottom, 3)):
        right -= 1
    pad = 8
    return img.crop((max(0, left - pad), max(0, top - pad), min(w, right + pad), min(h, bottom + pad)))


def main():
    for raw, out, cut_bottom, cut_top in SPEC:
        p = os.path.join(SRC, raw)
        if not os.path.exists(p):
            print("缺少", raw)
            continue
        img = Image.open(p).convert("RGB")
        w, h = img.size
        if cut_bottom:
            img = img.crop((0, 0, w, h - cut_bottom))
        if cut_top:
            img = img.crop((0, cut_top, img.size[0], img.size[1]))
        img = trim(img)
        img.save(os.path.join(SRC, out), "PNG", optimize=True)
        print("%s -> %s  %dx%d  %sKB" % (raw, out, img.size[0], img.size[1],
                                          os.path.getsize(os.path.join(SRC, out)) // 1024))


main()
