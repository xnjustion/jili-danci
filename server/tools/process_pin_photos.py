# -*- coding: utf-8 -*-
"""把 pin_*.png 实物图统一成正方形、600×600、四周留白，便于详情页展示
原件备份到 %TEMP%\\pin_orig
"""
import os
import glob
import shutil
import tempfile
from PIL import Image

DIR = r"E:\工控助手\client\src\static\symbols"
TARGET = 600
PAD = 24
BAK = os.path.join(tempfile.gettempdir(), "pin_orig")

os.makedirs(BAK, exist_ok=True)

for p in sorted(glob.glob(os.path.join(DIR, "pin_*.png"))):
    name = os.path.basename(p)
    bak = os.path.join(BAK, name)
    if not os.path.exists(bak):
        shutil.copy2(p, bak)

    im = Image.open(bak).convert("RGB")
    w, h = im.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    im = im.crop((left, top, left + side, top + side))
    im = im.resize((TARGET, TARGET), Image.LANCZOS)

    canvas = Image.new("RGB", (TARGET + PAD * 2, TARGET + PAD * 2), (255, 255, 255))
    canvas.paste(im, (PAD, PAD))
    canvas.save(p)
    print("%-20s %s -> %s" % (name, "%dx%d" % (w, h), canvas.size))
