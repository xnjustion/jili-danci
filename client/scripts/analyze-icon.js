const Jimp = require('jimp');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src/static/brand/app-icon-source.png');

const isWhite = (r, g, b) => r > 238 && g > 238 && b > 238;

(async () => {
  const img = await Jimp.read(SRC);
  const W = img.bitmap.width, H = img.bitmap.height;
  const px = (x, y) => Jimp.intToRGBA(img.getPixelColor(x, y));

  // 列profile：y 40..200 内的非白像素数
  const colProfile = [];
  for (let x = 0; x < W; x++) {
    let c = 0;
    for (let y = 40; y < 200; y++) {
      const p = px(x, y);
      if (!isWhite(p.r, p.g, p.b) && p.a > 0) c++;
    }
    colProfile.push(c);
  }
  // 行profile
  const rowProfile = [];
  for (let y = 0; y < H; y++) {
    let c = 0;
    for (let x = 0; x < W; x++) {
      const p = px(x, y);
      if (!isWhite(p.r, p.g, p.b) && p.a > 0) c++;
    }
    rowProfile.push(c);
  }

  const fmt = (arr, step) => {
    const out = [];
    for (let i = 0; i < arr.length; i += step) out.push(`${i}:${arr[i]}`);
    return out.join(' ');
  };
  console.log('size', W, H);
  console.log('COL', fmt(colProfile, 4));
  console.log('ROW', fmt(rowProfile, 4));
})();