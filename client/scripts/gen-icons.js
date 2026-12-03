const Jimp = require('jimp');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src/static/brand/app-icon-source.png');
const BRAND_DIR = path.join(ROOT, 'src/static/brand');
const TAB_DIR = path.join(ROOT, 'src/static/tabbar');

const BRAND_BLUE = 0x0e76ac;
const TAB_GRAY = 0x8a94a6;

function rgb(color) {
  return { r: (color >> 16) & 255, g: (color >> 8) & 255, b: color & 255 };
}

// 圆角遮罩：半径 r，在 w x h 画布上把四角设为透明
function roundMask(img, r) {
  const w = img.bitmap.width, h = img.bitmap.height;
  img.scan(0, 0, w, h, function (x, y, idx) {
    const inCorner =
      (x < r && y < r && (r - x) * (r - x) + (r - y) * (r - y) > r * r) ||
      (x >= w - r && y < r && (x - (w - 1 - r)) * (x - (w - 1 - r)) + (r - y) * (r - y) > r * r) ||
      (x < r && y >= h - r && (r - x) * (r - x) + (y - (h - 1 - r)) * (y - (h - 1 - r)) > r * r) ||
      (x >= w - r && y >= h - r && (x - (w - 1 - r)) * (x - (w - 1 - r)) + (y - (h - 1 - r)) * (y - (h - 1 - r)) > r * r);
    if (inCorner) this.bitmap.data[idx + 3] = 0;
  });
}

function fill(img, color, x0, y0, x1, y1) {
  const c = rgb(color);
  img.scan(x0, y0, x1 - x0, y1 - y0, function (x, y, idx) {
    this.bitmap.data[idx] = c.r;
    this.bitmap.data[idx + 1] = c.g;
    this.bitmap.data[idx + 2] = c.b;
    this.bitmap.data[idx + 3] = 255;
  });
}

(async () => {
  // 1) 品牌 logo：裁掉底部蓝色字条（y 0..198），居中保留小鸟，缩放到 240
  const src = await Jimp.read(SRC);
  const crop = src.clone().crop(0, 0, src.bitmap.width, 190);
  const logo = crop.clone().contain(240, 240, Jimp.HORIZONTAL_ALIGN_CENTER | Jimp.VERTICAL_ALIGN_MIDDLE);
  roundMask(logo, 48);
  await logo.writeAsync(path.join(BRAND_DIR, 'logo-bird.png'));

  // 1b) 小程序主图标：保留原图完整小鸟+蓝色字条，缩放到 144（微信后台上传用）
  const appIcon = src.clone().contain(144, 144, Jimp.HORIZONTAL_ALIGN_CENTER | Jimp.VERTICAL_ALIGN_MIDDLE);
  await appIcon.writeAsync(path.join(BRAND_DIR, 'app-icon-144.png'));

  // 2) 单色打开的书本图标（英语学习 tab）
  function makeBook(color) {
    const s = 81;
    const img = new Jimp(s, s, 0x00000000);
    const left = 10, right = s - 10;
    // 封面主体：两页，中间留书脊白缝
    img.scan(left, 18, right - left, s - 36, function (x, y, idx) {
      if (Math.abs(x - s / 2) < 4) return;
      const c = rgb(color);
      this.bitmap.data[idx] = c.r;
      this.bitmap.data[idx + 1] = c.g;
      this.bitmap.data[idx + 2] = c.b;
      this.bitmap.data[idx + 3] = 255;
    });
    // 书页白色横线（镂空）
    [30, 43, 56].forEach((yy) => {
      img.scan(left + 5, yy, right - left - 10, 3, function (x, y, idx) {
        if (Math.abs(x - s / 2) < 4) return;
        this.bitmap.data[idx] = 0xff;
        this.bitmap.data[idx + 1] = 0xff;
        this.bitmap.data[idx + 2] = 0xff;
        this.bitmap.data[idx + 3] = 255;
      });
    });
    return img;
  }

  // 3) 单色人像图标（我的 tab）
  function makeUser(color) {
    const s = 81;
    const img = new Jimp(s, s, 0x00000000);
    const c = rgb(color);
    const headR = 14, headCx = s / 2, headCy = 27;
    img.scan(0, 0, s, s, function (x, y, idx) {
      const dHead = Math.hypot(x - headCx, y - headCy);
      const body = ((x - headCx) * (x - headCx)) / (22 * 22) + ((y - 62) * (y - 62)) / (16 * 16);
      if (dHead <= headR || body <= 1) {
        this.bitmap.data[idx] = c.r;
        this.bitmap.data[idx + 1] = c.g;
        this.bitmap.data[idx + 2] = c.b;
        this.bitmap.data[idx + 3] = 255;
      }
    });
    return img;
  }

  await makeBook(TAB_GRAY).writeAsync(path.join(TAB_DIR, 'english.png'));
  await makeBook(BRAND_BLUE).writeAsync(path.join(TAB_DIR, 'english-active.png'));
  await makeUser(TAB_GRAY).writeAsync(path.join(TAB_DIR, 'mine.png'));
  await makeUser(BRAND_BLUE).writeAsync(path.join(TAB_DIR, 'mine-active.png'));

  console.log('icons generated');
})();
