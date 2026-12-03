# -*- coding: utf-8 -*-
"""元件百科实物图后处理：*.raw.png -> 裁白边、缩到 520、背景透明化

比全局白切安全：只用「与画布四边连通」的白色像素做透明化，
白色面板、白色灯泡这类本体大面积纯白的元件不会被挖空。
"""
import os
from collections import deque
from PIL import Image

SRC = r"E:\工控助手\client\src\static\devices"
MAX_SIDE = 520
PAD = 10
TRIM_TOL = 248     # 高于这个灰度算背景白（只用于裁边）
BG_TOL = 236       # 连通白背景阈值（用于透明化）
FEATHER = 8        # 背景边缘羽化宽度，让轮廓不那么硬


def trim(img):
    g = img.convert("L")
    w, h = g.size
    px = g.load()
    left, top, right, bottom = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            if px[x, y] < TRIM_TOL:
                if x < left:
                    left = x
                if x > right:
                    right = x
                if y < top:
                    top = y
                if y > bottom:
                    bottom = y
    if right < left or bottom < top:
        return img
    left = max(0, left - PAD)
    top = max(0, top - PAD)
    right = min(w, right + PAD + 1)
    bottom = min(h, bottom + PAD + 1)
    return img.crop((left, top, right, bottom))


def alpha_bg(img):
    """从四边泛洪，把与边缘连通的白色背景抹成透明"""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    seen = bytearray(w * h)
    q = deque()

    def push(x, y):
        i = y * w + x
        if seen[i]:
            return
        r, g, b, a = px[x, y]
        if r >= BG_TOL and g >= BG_TOL and b >= BG_TOL:
            seen[i] = 1
            q.append((x, y))

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)

    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h:
                push(nx, ny)

    # 羽化：紧挨透明区的半透明过渡，淡化硬边
    for _ in range(2):
        edge = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                near = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                        near = True
                        break
                if near and r >= BG_TOL and g >= BG_TOL and b >= BG_TOL:
                    edge.append((x, y))
        for x, y in edge:
            px[x, y] = (255, 255, 255, 90)
    return img


def main():
    for name in sorted(os.listdir(SRC)):
        if not name.lower().endswith(".raw.png"):
            continue
        p = os.path.join(SRC, name)
        img = Image.open(p).convert("RGBA")
        w, h = img.size
        scale = MAX_SIDE / float(max(w, h))
        if scale < 1:
            img = img.resize((int(w * scale), int(h * scale)), Image.LANCZOS)
        img = trim(img)
        img = alpha_bg(img)
        out = os.path.join(SRC, name.replace(".raw.png", ".png"))
        img.save(out, "PNG", optimize=True)
        alpha = img.split()[3]
        solid = sum(alpha.histogram()[16:])
        print("%s -> %sx%s 实体%.1f%% %sKB" % (os.path.basename(out), img.size[0], img.size[1],
                                              solid * 100.0 / (w * h * (scale ** 2 if scale < 1 else 1)),
                                              os.path.getsize(out) // 1024))


main()
