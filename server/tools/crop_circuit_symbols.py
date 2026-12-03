# 从两张符号图例截图中按网格裁出单个符号，输出为透明底 PNG
from PIL import Image
import os

SRC = {
    "sw": r"C:\Users\Administrator\AppData\Local\Doubao\User Data\ClipboardTemp\0e9fc4e1-5fe2-4f4b-8d6e-8fa64e46d6cb.png",
    "base": r"C:\Users\Administrator\AppData\Local\Doubao\User Data\ClipboardTemp\ff7c142e-fa80-4ca8-8fdf-5c38aa31c1d6.png",
}
OUT = r"E:\工控助手\client\src\static\symbols"
PREVIEW = r"C:\Users\Administrator\AppData\Local\Temp\symbols_preview.png"

ROWS = {
    "sw": [(88, 129), (207, 235), (312, 352), (424, 464), (536, 576)],
    "base": [(104, 145), (227, 247), (328, 370), (441, 481), (557, 589), (664, 705)],
}
BOX = 96

os.makedirs(OUT, exist_ok=True)
thumbs = []

for key, path in SRC.items():
    im = Image.open(path).convert("L")
    w, h = im.size
    px = im.load()
    for ri, (y0, y1) in enumerate(ROWS[key]):
        for ci in range(4):
            cx0 = int(w * ci / 4)
            cx1 = int(w * (ci + 1) / 4)
            xs, ys = [], []
            for y in range(y0, min(y1, h - 1) + 1):
                for x in range(cx0, min(cx1, w)):
                    if px[x, y] < 128:
                        xs.append(x)
                        ys.append(y)
            if not xs:
                print("EMPTY", key, ri, ci)
                continue
            x0, x1 = min(xs) - 3, max(xs) + 3
            yy0, yy1 = min(ys) - 3, max(ys) + 3
            x0, yy0 = max(0, x0), max(0, yy0)
            x1, yy1 = min(w - 1, x1), min(h - 1, yy1)
            crop = im.crop((x0, yy0, x1 + 1, yy1 + 1))
            cw, ch = crop.size
            s = min(BOX / float(cw), BOX / float(ch))
            nw, nh = max(1, int(cw * s)), max(1, int(ch * s))
            crop = crop.resize((nw, nh), Image.LANCZOS)
            canvas = Image.new("L", (BOX, BOX), 255)
            canvas.paste(crop, ((BOX - nw) // 2, (BOX - nh) // 2))
            rgba = canvas.convert("RGBA")
            rgba.putdata([(0, 0, 0, 0) if p > 238 else (40, 44, 52, 255) for p in canvas.getdata()])
            name = "%s_%02d.png" % (key, ri * 4 + ci + 1)
            rgba.save(os.path.join(OUT, name))
            thumbs.append((name, canvas.resize((BOX, BOX), Image.LANCZOS)))

# 预览拼图：每格 110px，标签写在下方不方便，直接按顺序排
cols = 8
rows_n = (len(thumbs) + cols - 1) // cols
cell = 120
sheet = Image.new("RGB", (cols * cell, rows_n * (cell + 18)), (255, 255, 255))
from PIL import ImageDraw
dr = ImageDraw.Draw(sheet)
for i, (name, img) in enumerate(thumbs):
    r, c = i // cols, i % cols
    sheet.paste(img.convert("RGB"), (c * cell + 12, r * (cell + 18) + 6))
    dr.text((c * cell + 8, r * (cell + 18) + 108), name.replace(".png", ""), fill=(80, 80, 80))
sheet.save(PREVIEW)
print("saved", len(thumbs), "symbols ->", OUT)
print("preview:", PREVIEW)
