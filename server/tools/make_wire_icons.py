# 生成 IEC 电线线色图标（透明底 PNG）：棕色相线、蓝色零线、黑灰相线、黄绿双色地线
from PIL import Image, ImageDraw
import os

OUT = r"E:\工控助手\client\src\static\symbols"
PREVIEW = r"C:\Users\Administrator\AppData\Local\Temp\wire_preview.png"

BROWN = (140, 90, 48)
BLUE = (32, 58, 196)
BLACK = (58, 58, 58)
GREY = (200, 200, 200)
GREEN = (0, 166, 81)
YELLOW = (255, 210, 0)
COPPER = (224, 140, 62)

W, H = 150, 40
BODY = (2, 9, 116, 31)


def make_wire(base, striped=False):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 导线主体
    d.rounded_rectangle(BODY, radius=10, fill=base + (255,) if len(base) == 3 else base)
    if striped:
        px = img.load()
        for y in range(BODY[1], BODY[3] + 1):
            for x in range(BODY[0], BODY[2] + 1):
                if ((x + y) // 7) % 2 == 0:
                    px[x, y] = YELLOW + (255,)
        # 重新描圆角轮廓，让条纹收进形状内
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).rounded_rectangle(BODY, radius=10, fill=255)
        striped_layer = img.copy()
        out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        out.paste(striped_layer, (0, 0), mask)
        img = out
        d = ImageDraw.Draw(img)
    # 顶部高光
    d.rounded_rectangle([10, 12, 108, 16], radius=2, fill=(255, 255, 255, 26))
    # 底部阴影
    d.rounded_rectangle([8, 27, 110, 31], radius=2, fill=(0, 0, 0, 32))
    # 铜芯
    d.rounded_rectangle([112, 17, 144, 24], radius=4, fill=COPPER + (255,))
    d.rounded_rectangle([124, 18, 144, 21], radius=2, fill=(255, 196, 130, 255))
    return img


SPECS = [
    ("wire_a_l", BROWN, False),
    ("wire_a_n", BLUE, False),
    ("wire_a_l1", BROWN, False),
    ("wire_a_l2", BLACK, False),
    ("wire_a_l3", GREY, False),
    ("wire_a_pe", GREEN, True),
    ("wire_b_l", BROWN, False),
    ("wire_b_n", BLUE, False),
    ("wire_b_l1", BLACK, False),
    ("wire_b_l2", BROWN, False),
    ("wire_b_l3", GREY, False),
    ("wire_b_pe", GREEN, True),
]

os.makedirs(OUT, exist_ok=True)
thumbs = []
for name, color, striped in SPECS:
    img = make_wire(color, striped)
    img.save(os.path.join(OUT, name + ".png"))
    thumbs.append((name, img))

cell_w, cell_h = 170, 56
sheet = Image.new("RGB", (cell_w * 2, cell_h * 6 + 10), (255, 255, 255))
for i, (name, img) in enumerate(thumbs):
    r, c = i // 2, i % 2
    sheet.paste(img.convert("RGB"), (c * cell_w + 8, r * cell_h + 10))
from PIL import ImageDraw as ID

dr = ID.Draw(sheet)
for i, (name, img) in enumerate(thumbs):
    r, c = i // 2, i % 2
    dr.text((c * cell_w + 10, r * cell_h + 44), name, fill=(90, 90, 90))
sheet.save(PREVIEW)
print("saved", len(thumbs), "wires")
print("preview:", PREVIEW)
