# -*- coding: utf-8 -*-
"""把两张非白底实物图（绿布、蓝底）的纯色背景刷白，再统一裁正方形
用 %TEMP%\\pin_orig 里的原件，不叠加多次压缩
"""
import os
import tempfile
from PIL import Image

DIR = r"E:\工控助手\client\src\static\symbols"
BAK = os.path.join(tempfile.gettempdir(), "pin_orig")
TARGET = 600
PAD = 24

# name, 判定规则
JOBS = [
    ("pin_dock.png", "green"),
    ("pin_rj11.png", "blue"),
]


def is_bg(r, g, b, rule):
    if rule == "green":
        return (g - max(r, b)) > 14 and g > 45
    if rule == "blue":
        return (b - max(r, g)) > 26 and b > 90
    return False


for name, rule in JOBS:
    src = os.path.join(BAK, name)
    im = Image.open(src).convert("RGB")
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if is_bg(r, g, b, rule):
                px[x, y] = (255, 255, 255)

    side = min(w, h)
    im = im.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))
    im = im.resize((TARGET, TARGET), Image.LANCZOS)
    canvas = Image.new("RGB", (TARGET + PAD * 2, TARGET + PAD * 2), (255, 255, 255))
    canvas.paste(im, (PAD, PAD))
    out = os.path.join(DIR, name)
    canvas.save(out)
    print("rebuilt:", name, canvas.size)
