const fs = require('fs');
const dir = 'E:/叽里单词/client/src/data/english/';
const core = JSON.parse(fs.readFileSync(dir + 'core.json', 'utf8'));
console.log('CORE sample:', JSON.stringify(core[0]));
console.log('CORE keys:', Object.keys(core[0]).join(','));
for (const f of ['nce-new-1.json','nce-new-2.json']) {
  const p = 'E:/叽里单词/server/public/english/data/' + f;
  if (!fs.existsSync(p)) { console.log(f, 'MISSING'); continue; }
  const b = fs.readFileSync(p, 'utf8');
  if (!b.trimStart().startsWith('[')) { console.log(f, 'NOT JSON', b.slice(0, 20)); continue; }
  const arr = JSON.parse(b);
  console.log('===', f, 'count', arr.length);
  console.log('sample:', JSON.stringify(arr[0]));
  console.log('keys:', Object.keys(arr[0]).join(','));
}
