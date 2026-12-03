const Jimp = require('jimp');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src/static/brand/app-icon-source.png');
const OUT = path.join(ROOT, 'src/static/brand/avatar-bird.png');

// 只取小鸟主体：避开左侧三条横线(x<76)、底部蓝条(y>191)、右上文字气泡
const CX = 76, CY = 36, CW = 144, CH = 156; // 原图 x 76..219, y 36..191

const FEET_BODY = [0xf2, 0xa8, 0x40, 255];
const FEET_LINE = [0xbf, 0x74, 0x22, 255];

function stroke(data, W, H, x0, y0, x1, y1, radius, rgba) {
  const yMin = Math.max(0, Math.floor(Math.min(y0, y1) - radius));
  const yMax = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + radius));
  const xMin = Math.max(0, Math.floor(Math.min(x0, x1) - radius));
  const xMax = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + radius));
  const dx = x1 - x0, dy = y1 - y0;
  const len2 = dx * dx + dy * dy || 1;
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const px = x0 + dx * t, py = y0 + dy * t;
      if (Math.hypot(x - px, y - py) > radius) continue;
      const i = (y * W + x) * 4;
      data[i] = rgba[0];
      data[i + 1] = rgba[1];
      data[i + 2] = rgba[2];
      data[i + 3] = rgba[3];
    }
  }
}

// 一只脚：短粗小腿 + 三根分开的脚趾；dir=-1 左脚，1 右脚
function drawFoot(data, W, H, x, baseY, dir) {
  const ankleY = baseY - 8;
  const footY = baseY - 1;
  const toes = [
    [x - 4.5, footY + 2.5],
    [x + dir * 0.5, footY + 3.2],
    [x + 4.5, footY + 2]
  ];
  stroke(data, W, H, x, ankleY, x + dir * 0.6, footY, 2.9, FEET_LINE);
  stroke(data, W, H, x, ankleY, x + dir * 0.6, footY, 2.0, FEET_BODY);
  for (const [tx, ty] of toes) {
    stroke(data, W, H, x + dir * 0.6, footY, tx, ty, 2.3, FEET_LINE);
    stroke(data, W, H, x + dir * 0.6, footY, tx, ty, 1.5, FEET_BODY);
  }
}

(async () => {
  const src = await Jimp.read(SRC);
  const img = src.clone().crop(CX, CY, CW, CH);
  const W = img.bitmap.width, H = img.bitmap.height;
  const data = img.bitmap.data;

  const at = (x, y) => (y * W + x) * 4;
  const minC = (i) => Math.min(data[i], data[i + 1], data[i + 2]);

  // 近白背景标记 + 从四边连通填充（保留浅色腹部）
  const isBg = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (minC(at(x, y)) > 214) isBg[y * W + x] = 1;
    }
  }
  const stack = [];
  for (let x = 0; x < W; x++) {
    if (isBg[x]) stack.push([x, 0]);
    if (isBg[(H - 1) * W + x]) stack.push([x, H - 1]);
  }
  for (let y = 0; y < H; y++) {
    if (isBg[y * W]) stack.push([0, y]);
    if (isBg[y * W + W - 1]) stack.push([W - 1, y]);
  }
  const removed = new Uint8Array(W * H);
  while (stack.length) {
    const [x, y] = stack.pop();
    const k = y * W + x;
    if (removed[k] || !isBg[k]) continue;
    removed[k] = 1;
    if (x + 1 < W) stack.push([x + 1, y]);
    if (x - 1 >= 0) stack.push([x - 1, y]);
    if (y + 1 < H) stack.push([x, y + 1]);
    if (y - 1 >= 0) stack.push([x, y - 1]);
  }

  // 右上角文字气泡整块清掉
  for (let y = 0; y <= 70; y++) {
    for (let x = 100; x < W; x++) data[at(x, y) + 3] = 0;
  }

  // alpha
  for (let k = 0; k < W * H; k++) {
    const i = k * 4;
    if (removed[k]) {
      data[i + 3] = 0;
    } else {
      let a = (244 - minC(i)) / 18;
      if (a > 1) a = 1;
      if (a < 0) a = 0;
      data[i + 3] = Math.round(a * 255);
    }
  }

  // 只保留与主体连通的像素
  const label = new Int32Array(W * H).fill(-1);
  const sizes = [];
  let nextLabel = 0;
  for (let start = 0; start < W * H; start++) {
    if (label[start] !== -1 || data[start * 4 + 3] < 12) continue;
    const queue = [start];
    label[start] = nextLabel;
    let size = 0;
    while (queue.length) {
      const k = queue.pop();
      size++;
      const x = k % W, y = (k - x) / W;
      const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], [x + 1, y + 1], [x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1]];
      for (const [nx, ny] of nb) {
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nk = ny * W + nx;
        if (label[nk] !== -1 || data[nk * 4 + 3] < 12) continue;
        label[nk] = nextLabel;
        queue.push(nk);
      }
    }
    sizes.push(size);
    nextLabel++;
  }
  let biggest = 0;
  for (let i = 1; i < sizes.length; i++) if (sizes[i] > sizes[biggest]) biggest = i;
  for (let k = 0; k < W * H; k++) {
    if (label[k] !== -1 && label[k] !== biggest) data[k * 4 + 3] = 0;
  }

  // 主体底部
  let bottom = 0;
  for (let y = H - 1; y >= 0; y--) {
    let has = false;
    for (let x = 0; x < W; x++) if (data[at(x, y) + 3] > 20) { has = true; break; }
    if (has) { bottom = y; break; }
  }

  // 肚皮中心：底部 20 行里"厚度最大"的那一列（平滑后取峰），比重心更稳，不会被尾巴拉偏
  const colSum = new Float64Array(W);
  for (let x = 0; x < W; x++) {
    let s = 0;
    for (let y = Math.max(0, bottom - 20); y <= bottom; y++) s += data[at(x, y) + 3];
    colSum[x] = s;
  }
  const smooth = new Float64Array(W);
  for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let d = -6; d <= 6; d++) {
      const xx = x + d;
      if (xx >= 0 && xx < W) { s += colSum[xx]; n++; }
    }
    smooth[x] = s / n;
  }
  let peak = 0;
  for (let x = 1; x < W; x++) if (smooth[x] > smooth[peak]) peak = x;
  // 侧身轮廓的"最厚列"会偏左，脚位改按身体宽度比例落到肚皮底部中间
  let bodyL = -1, bodyR = -1;
  for (let x = 0; x < W; x++) {
    if (smooth[x] > 12) { if (bodyL < 0) bodyL = x; bodyR = x; }
  }
  const footCx = bodyL >= 0 ? Math.round(bodyL + (bodyR - bodyL) * 0.46) : Math.round(W * 0.45);

  // 底部平切收成圆弧（肚子底部而不是刀口）
  const RB = 8;
  const baseY = Math.max(0, bottom - RB);
  let bl = -1, br = -1;
  for (let x = 0; x < W; x++) if (data[at(x, baseY) + 3] > 20) { if (bl < 0) bl = x; br = x; }
  if (bl >= 0) {
    const cxLine = (bl + br) / 2;
    const halfBase = (br - bl) / 2;
    for (let y = baseY + 1; y <= bottom; y++) {
      const t = (y - baseY) / RB;
      const allow = halfBase * Math.sqrt(Math.max(0, 1 - t * t));
      for (let x = bl; x <= br; x++) {
        if (Math.abs(x - cxLine) > allow) data[at(x, y) + 3] = 0;
      }
    }
  }

  // 包围盒（先不含脚）
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (data[at(x, y) + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const bw = maxX - minX + 1, bh = maxY - minY + 1;

  // 底部预留一条空间放脚，脚画在干净画布上，不会被裁
  const FOOT_ROOM = 7;
  const tight = new Jimp(bw, bh + FOOT_ROOM, 0x00000000);
  tight.composite(img.clone().crop(minX, minY, bw, bh), 0, 0);

  const tData = tight.bitmap.data;
  const tW = tight.bitmap.width, tH = tight.bitmap.height;
  const footBaseY = bh + 1; // 脚踝从肚皮底部起，脚趾探到 bh+4
  const footX = footCx - minX;
  drawFoot(tData, tW, tH, footX - 9, footBaseY, -1);
  drawFoot(tData, tW, tH, footX + 9, footBaseY, 1);

  const side = Math.max(tW, tH);
  const square = new Jimp(side, side, 0x00000000);
  square.composite(tight, Math.round((side - tW) / 2), Math.round((side - tH) / 2));
  const paddedSide = Math.round(side * 1.08);
  const padded = new Jimp(paddedSide, paddedSide, 0x00000000);
  padded.composite(square, Math.round((paddedSide - side) / 2), Math.round((paddedSide - side) / 2));
  padded.resize(256, 256, Jimp.RESIZE_BICUBIC);
  await padded.writeAsync(OUT);

  console.log({ bottom, footCx, bbox: [minX, minY, bw, bh] });
})();