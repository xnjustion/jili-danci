const fs = require('fs');
const dir = 'E:/叽里单词/server/public/english/data/';
const dict = JSON.parse(fs.readFileSync(dir + 'dict.json', 'utf8'));
const core = JSON.parse(fs.readFileSync('E:/叽里单词/client/src/data/english/core.json', 'utf8'));
const tagStat = arr => {
  const t = {};
  arr.forEach(w => (w.g || []).forEach(x => t[x] = (t[x] || 0) + 1));
  return t;
};
console.log('dict len', dict.length, 'core len', core.length);
console.log('dict tags', JSON.stringify(tagStat(dict)));
console.log('core tags', JSON.stringify(tagStat(core)));
const coreSet = new Set(core.map(w => w.w));
const extra = dict.filter(w => !coreSet.has(w.w));
console.log('dict 中不在 core 的词数', extra.length);
const extraTags = tagStat(extra);
console.log('extra tags', JSON.stringify(extraTags));
// 词条字段完整性抽样
const noMeaning = dict.filter(w => !w.t).length;
console.log('dict 无释义词数', noMeaning);
