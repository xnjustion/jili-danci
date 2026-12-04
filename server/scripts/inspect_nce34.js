const fs = require('fs');
const dir = 'E:/叽里单词/server/public/english/data/';
for (const f of ['nce-new-1.json','nce-new-2.json','nce-new-3.json','nce-new-4.json']) {
  const arr = JSON.parse(fs.readFileSync(dir + f, 'utf8'));
  const noTrans = arr.filter(w => !w.trans || !w.trans.length).length;
  const noWord = arr.filter(w => !w.word).length;
  const dup = arr.length - new Set(arr.map(w => w.word)).size;
  console.log(f, 'count', arr.length, 'noTrans', noTrans, 'noWord', noWord, 'dup', dup);
}
