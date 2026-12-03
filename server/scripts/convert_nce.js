/**
 * 把 TypeWords 新概念 1~4 册原始词表（server/public/english/data/nce-new-*.json）
 * 转换为本工程词条格式 w/p/t/d/x/g/r，输出到 client/src/data/english/nce/ 供小程序打包使用。
 * 字段映射：
 *   w  <- word
 *   p  <- phonetic0 / phonetic1
 *   t  <- trans[].pos + ' ' + trans[].cn ，换行分段（对齐 core.json 的 t）
 *   d  <- 暂无英文释义（TypeWords 源未提供英释），留空
 *   x  <- 变形/搭配线索，短语 phrases.c 前缀整理
 *   g  <- 册级标签 nce1..nce4
 *   r  <- 册内序号
 */
const fs = require('fs');
const path = require('path');

const SRC_DIR = 'E:/工控助手/server/public/english/data';
const OUT_DIR = 'E:/工控助手/server/public/english/data/nce';

const BOOKS = [
  { file: 'nce-new-1.json', tag: 'nce1', label: '新概念英语-1' },
  { file: 'nce-new-2.json', tag: 'nce2', label: '新概念英语-2' },
  { file: 'nce-new-3.json', tag: 'nce3', label: '新概念英语-3' },
  { file: 'nce-new-4.json', tag: 'nce4', label: '新概念英语-4' },
  { file: 'PETS_3.json', tag: 'pets3', label: '公共英语三级(PETS-3)' }
];

function clean(s) { return String(s || '').replace(/\r\n?/g, '\n').trim(); }

function transToText(trans) {
  if (!Array.isArray(trans)) return '';
  const lines = trans.map(item => {
    const pos = clean(item.pos);
    const cn = clean(item.cn);
    if (pos && cn) return `${pos} ${cn}`;
    return cn || pos;
  }).filter(Boolean);
  return lines.join('\n');
}

function buildX(phrases, relWords) {
  const parts = [];
  if (Array.isArray(phrases) && phrases.length) {
    parts.push('p:' + phrases.slice(0, 6).map(ph => clean(ph.c)).filter(Boolean).join('/'));
  }
  if (relWords && relWords.root) parts.push('root:' + clean(relWords.root));
  return parts.join('/');
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const summary = [];
for (const book of BOOKS) {
  const raw = JSON.parse(fs.readFileSync(path.join(SRC_DIR, book.file), 'utf8'));
  const out = raw.map((item, idx) => {
    const w = clean(item.word).toLowerCase();
    const p = clean(item.phonetic0 || item.phonetic1);
    const t = transToText(item.trans);
    const x = buildX(item.phrases, item.relWords);
    return {
      w,
      p,
      t,
      d: '',
      x,
      g: [book.tag],
      r: idx + 1
    };
  }).filter(entry => /^[a-z][a-z'-]*$/i.test(entry.w));

  const outFile = path.join(OUT_DIR, book.file);
  fs.writeFileSync(outFile, JSON.stringify(out), 'utf8');
  const noTrans = out.filter(e => !e.t).length;
  summary.push({ book: book.label, tag: book.tag, count: out.length, noTrans, bytes: fs.statSync(outFile).size });
}

// 汇总索引：前端一次性 import，按册标签取用
const all = [];
for (const book of BOOKS) {
  const arr = JSON.parse(fs.readFileSync(path.join(OUT_DIR, book.file), 'utf8'));
  all.push(...arr);
}
fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(all), 'utf8');

console.log(JSON.stringify(summary, null, 2));
console.log('TOTAL', all.length, 'index bytes', fs.statSync(path.join(OUT_DIR, 'index.json')).size);
