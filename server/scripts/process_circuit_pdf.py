# -*- coding: utf-8 -*-
"""
试点：从「已解密」PDF 提取前 20 个课题的嵌入 JPEG，
颜色隔离去除紫色半透明水印（深紫字芯/竖排署名接受残留），
输出到 server/public/images/circuit/。
"""
import pymupdf, sys, io, os
from PIL import Image
import numpy as np
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

sys.path.insert(0, os.path.dirname(__file__))
from circuit_titles import TITLES

PDF = r"E:\电工实物高清彩图.已解密.pdf"
OUT_DIR = r"E:\工控助手\server\public\images\circuit"
os.makedirs(OUT_DIR, exist_ok=True)

def remove_purple(img):
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    # 紫色/品红水印：R、B 偏高，G 偏低，整体偏亮（半透明叠白底）
    purple = (R > 140) & (B > 140) & (G < 175) & ((R - G) > 28) & ((B - G) > 28)
    a[purple] = [255, 255, 255]
    return Image.fromarray(a.astype("uint8"))

doc = pymupdf.open(PDF)
N = 20
saved = []
for idx in range(N):
    pno = idx + 2  # 第1页目录，正文从第2页起
    page = doc[pno - 1]
    imgs = page.get_images(full=True)
    if not imgs:
        print("WARN no image p", pno); continue
    xref = imgs[0][0]
    info = doc.extract_image(xref)
    img = Image.open(io.BytesIO(info["image"])).convert("RGB")
    img = remove_purple(img)
    fname = f"circuit-{idx+1:02d}.jpg"
    img.save(os.path.join(OUT_DIR, fname), quality=84, optimize=True)
    saved.append((idx + 1, TITLES[idx], fname, img.size))

for s in saved:
    print(s)
print("TOTAL", len(saved))
