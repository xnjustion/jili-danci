// 观察原图底部：蓝条上边缘、肚皮轮廓、是否真的有脚
const Jimp = require('jimp');
const SRC = 'C:\\Users\\Administrator\\Desktop\\QQ20261127-085913.png';

(async () => {
  const img = await Jimp.read(SRC);
  const { width: W, data } = img.bitmap;
  const px = (x, y) => {
    const i = (y * W + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const isBlueBar = ([r, g, b]) => b > 120 && b - r > 55 && g > r + 30 && g < 165;
  const isWhite = ([r, g, b]) => r > 205 && g > 205 && b > 205;

  for (let y = 176; y <= 214; y += 2) {
    let nonBg = [];
    let blueCount = 0;
    for (let x = 70; x < 220; x++) {
      const c = px(x, y);
      if (isBlueBar(c)) blueCount++;
      else if (!isWhite(c)) nonBg.push(x);
    }
    const range = nonBg.length ? `${nonBg[0]}..${nonBg[nonBg.length - 1]} (${nonBg.length}px)` : '-';
    console.log(`y=${y} blue=${String(blueCount).padStart(3)} nonBg=${range}`);
  }

  // 采样几处颜色
  console.log('color @ (130,190)', px(130, 190), '@ (130,200)', px(130, 200), '@ (110,196)', px(110, 196));
})();