const https = require('https');
const fs = require('fs');
const dir = 'E:/工控助手/server/public/english/data';
const files = ['nce-new-3.json','nce-new-4.json'];
function get(url, tries=8) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://typewords.cc/' }, timeout: 25000, rejectUnauthorized: false }, res => {
        let chunks=[]; res.on('data', c => chunks.push(c)); res.on('end', () => resolve({ code: res.statusCode, buf: Buffer.concat(chunks) }));
      }).on('error', e => { if(n<tries) setTimeout(()=>attempt(n+1), 2500); else reject(e); });
    };
    attempt(1);
  });
}
(async () => {
  for (const f of files) {
    const url = 'https://files.typewords.cc/dicts/en/word/' + f;
    for (let n=1; n<=8; n++) {
      try {
        const r = await get(url, 1);
        const head = r.buf.slice(0, 15).toString('utf8');
        console.log('try', n, f, r.code, r.buf.length, JSON.stringify(head));
        if (r.code === 200 && head.trimStart().startsWith('[')) { fs.writeFileSync(dir + '/' + f, r.buf); console.log('  SAVED'); break; }
      } catch (e) { console.log('  ERR', e.message); await new Promise(r=>setTimeout(r,2500)); }
    }
  }
})();
