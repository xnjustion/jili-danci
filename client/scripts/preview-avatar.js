const Jimp = require('jimp');
const path = require('path');
const BRAND = path.join(__dirname, '..', 'src', 'static', 'brand');

function circle(img, cx, cy, r, color) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) img.setPixelColor(color, cx + x, cy + y);
    }
  }
}

function circleRing(img, cx, cy, r, color) {
  for (let a = 0; a < 360; a += 0.2) {
    const rad = (a * Math.PI) / 180;
    img.setPixelColor(color, Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r));
  }
}

function gradientCircle(img, cx, cy, r, c1, c2) {
  const s = Jimp.intToRGBA(c1), e = Jimp.intToRGBA(c2);
  for (let y = -r; y <= r; y++) {
    const t = (y + r) / (2 * r);
    const col = Jimp.rgbaToInt(
      Math.round(s.r + (e.r - s.r) * t),
      Math.round(s.g + (e.g - s.g) * t),
      Math.round(s.b + (e.b - s.b) * t),
      255
    );
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) img.setPixelColor(col, cx + x, cy + y);
    }
  }
}

(async () => {
  const W = 780, H = 320;
  const canvas = new Jimp(W, H, 0xF6F8FCFF);
  const bird = await Jimp.read(path.join(BRAND, 'avatar-bird.png'));
  const old = await Jimp.read(path.join(BRAND, 'logo-bird.png'));

  const r = 56;
  const ys = 150;

  // 1 新版：浅蓝圆 + 透明鸟
  gradientCircle(canvas, 130, ys, r, 0xE9F5FCFF, 0xD3EAF7FF);
  circleRing(canvas, 130, ys, r, 0xCBE4F4FF);
  canvas.composite(bird.clone().resize(104, 104, Jimp.RESIZE_BICUBIC), 130 - 52, ys - 52);

  // 2 变体：白底圆 + 透明鸟
  circle(canvas, 390, ys, r, 0xFFFFFFFF);
  circleRing(canvas, 390, ys, r, 0xE3E8F0FF);
  canvas.composite(bird.clone().resize(104, 104, Jimp.RESIZE_BICUBIC), 390 - 52, ys - 52);

  // 3 旧版：深蓝圆 + 白卡片方图
  gradientCircle(canvas, 650, ys, r, 0x0E76ACFF, 0x3FA9B8FF);
  canvas.composite(old.clone().resize(88, 88, Jimp.RESIZE_BICUBIC), 650 - 44, ys - 44);

  const out = path.join(BRAND, 'avatar-preview.png');
  await canvas.writeAsync(out);
  console.log('written', out);
})();