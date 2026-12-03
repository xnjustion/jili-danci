const fs = require('fs');
const j = JSON.parse(fs.readFileSync(process.env.TEMP + '/tw_live.json', 'utf8'));
console.log('total dicts', j.length);
const rows = j.map(d => ({ id: d.id, en: d.enName, name: d.name, url: d.url, len: d.length, cat: d.category, cover: d.cover }));
console.log('---- all ----');
rows.forEach(r => console.log(r.id, '|', r.en, '|', r.name, '|', r.url, '|', r.len, '|', r.cat));
console.log('---- NCE/新概念 ----');
rows.filter(r => /nce|concept|新概念/i.test(r.en + r.name + r.url)).forEach(r => console.log(JSON.stringify(r)));
