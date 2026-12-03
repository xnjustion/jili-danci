# -*- coding: utf-8 -*-
"""把 26 张 pin_*.png 拼成一张预览图，便于一次性核对"""
import os
import glob
from PIL import Image, ImageDraw

DIR = r"E:\工控助手\client\src\static\symbols"
OUT = os.path.join(os.environ["TEMP"], "pin_preview.png")
CELL = 200
COLS = 6
files = sorted(glob.glob(os.path.join(DIR, "pin_*.png")))
rows = (len(files) + COLS - 1) // COLS
canvas = Image.new("RGB", (COLS * CELL, rows * (CELL + 24)), (245, 246, 248))
d = ImageDraw.Draw(canvas)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB").resize((CELL - 8, CELL - 8), Image.LANCZOS)
    x = (i % COLS) * CELL + 4
    y = (i // COLS) * (CELL + 24) + 4
    canvas.paste(im, (x, y))
    d.text((x + 2, y + CELL - 6), os.path.basename(f).replace("pin_", "").replace(".png", ""), fill=(20, 20, 20))
canvas.save(OUT)
print(OUT, canvas.size, len(files))
