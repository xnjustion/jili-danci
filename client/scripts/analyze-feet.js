// 找出原图标里小鸟脚（橙色）的位置，判断裁剪窗口是否切掉了脚
const Jimp = require('jimp');

const SRC = 'C:\\Users\\Administrator\\Desktop\\QQ20261127-085913.png';

(async () => {
  const img = await Jimp.read(SRC);
  const { width: W, height: H, data } = img.bitmap;

  const isOrange = (r, g, b) =>
    r > 190 && g > 110 && g < 200 && b < 120 && r - b > 90;

  let minX = W, minY = H, maxX = -1, maxY = -1, count = 0;
  const rows = {};
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (!isOrange(data[i], data[i + 1], data[i + 2])) continue;
      count++;
      rows[y] = (rows[y] || 0) + 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  console.log('image', W, H);
  console.log('orange pixels', count, 'bbox', { minX, minY, maxX, maxY });
  const list = Object.entries(rows)
    .map(([y, c]) => [Number(y), c])
    .filter(([y]) => y > 150)
    .sort((a, b) => a[0] - b[0]);
  console.log('orange rows y>150:', JSON.stringify(list));

  // 顺便看看蓝条起始行
  for (let y = H - 1; y > 0; y--) {
    const i = (y * W + 20) * 4;
    const dark = data[i] < 60 && data[i + 1] < 120 && data[i + 2] > 130;
    if (!dark) {
      console.log('blue bar top edge ~', y + 1);
      break;
    }
  }
})();