# -*- coding: utf-8 -*-
"""裁掉带水印的几张实物图的上/下边缘，再统一重排成正方形"""
import os
import tempfile
from PIL import Image

DIR = r"E:\工控助手\client\src\static\symbols"
BAK = os.path.join(tempfile.gettempdir(), "pin_orig")
TARGET = 600
PAD = 24

# name: (left, top, right, bottom) 比例
CROPS = {
    "pin_firewire.png": (0.0, 0.13, 1.0, 0.99),
    "pin_lightning.png": (0.0, 0.11, 1.0, 0.99),
    "pin_ps2.png": (0.0, 0.16, 1.0, 0.99),
    "pin_sd.png": (0.0, 0.0, 0.90, 0.88),
}

for name, box in CROPS.items():
    src = os.path.join(BAK, name)
    im = Image.open(src).convert("RGB")
    w, h = im.size
    l, t, r, b = box
    im = im.crop((int(w * l), int(h * t), int(w * r), int(h * b)))
    w, h = im.size
    side = min(w, h)
    im = im.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))
    im = im.resize((TARGET, TARGET), Image.LANCZOS)
    canvas = Image.new("RGB", (TARGET + PAD * 2, TARGET + PAD * 2), (255, 255, 255))
    canvas.paste(im, (PAD, PAD))
    canvas.save(os.path.join(DIR, name))
    print("crop+rebuild:", name)
