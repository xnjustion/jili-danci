const https = require('https');
const fs = require('fs');
const path = require('path');

const BASE = 'https://files.typewords.cc/dicts/en/word/';
const BOOKS = ['PETS_3.json', 'PETS3-2023.json'];
const OUT_DIR = 'E:/叽里单词/server/public/english/data';

function fetchRetry(url, tries = 8) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      const req = https.get(url, { rejectUnauthorized: false, headers: { 'User-Agent': 'node', Referer: 'https://typewords.cc/' } }, (r) => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) { return fetchRetry(r.headers.location, tries).then(resolve, reject); }
        if (r.statusCode !== 200) { r.resume(); return reject(new Error('HTTP ' + r.statusCode)); }
        const chunks = [];
        r.on('data', c => chunks.push(c));
        r.on('end', () => resolve(Buffer.concat(chunks)));
      });
      req.on('error', reject);
      req.setTimeout(15000, () => req.destroy(new Error('timeout')));
    };
    let n = 0;
    const loop = () => attempt(0);
    loop();
    function attemptLocal() {}
  });
}

// 简化版：带重试的下载
function download(file) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const run = () => {
      https.get(BASE + file, { rejectUnauthorized: false, headers: { 'User-Agent': 'node', Referer: 'https://typewords.cc/' } }, (r) => {
        if (r.statusCode !== 200) { r.resume(); if (++n < 8) return setTimeout(run, 1500 + Math.random() * 1000); return reject(new Error('HTTP ' + r.statusCode)); }
        const chunks = [];
        r.on('data', c => chunks.push(c));
        r.on('end', () => resolve(Buffer.concat(chunks)));
      }).on('error', (e) => { if (++n < 8) setTimeout(run, 1500 + Math.random() * 1000); else reject(e); });
    };
    run();
  });
}

(async () => {
  for (const f of BOOKS) {
    try {
      const buf = await download(f);
      const arr = JSON.parse(buf.toString('utf8'));
      const noTrans = arr.filter(x => !x.trans || !x.trans.length).length;
      fs.writeFileSync(path.join(OUT_DIR, f), buf);
      console.log(f, 'count', arr.length, 'noTrans', noTrans, 'bytes', buf.length);
      console.log('  sample:', JSON.stringify(arr[0]).slice(0, 220));
    } catch (e) { console.log(f, 'FAIL', e.message); }
  }
})();
