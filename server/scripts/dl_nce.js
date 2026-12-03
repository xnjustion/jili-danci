const https = require('https');
const fs = require('fs');
const dir = 'E:/工控助手/server/public/english/data';
const files = ['nce-new-1.json','nce-new-2.json','nce-new-3.json','nce-new-4.json'];
function get(url, tries=4) {
  return new Promise((resolve, reject) => {
    let last;
    const attempt = (n) => {
      https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://typewords.cc/' }, timeout: 20000,
        rejectUnauthorized: false }, res => {
        let chunks=[]; res.on('data', c => chunks.push(c)); res.on('end', () => resolve({ code: res.statusCode, buf: Buffer.concat(chunks) }));
      }).on('error', e => { last=e; if(n<tries) setTimeout(()=>attempt(n+1), 1500); else reject(e); });
    };
    attempt(1);
  });
}
(async () => {
  for (const f of files) {
    const url = 'https://files.typewords.cc/dicts/en/word/' + f;
    try {
      const r = await get(url);
      const head = r.buf.slice(0, 15).toString('utf8');
      console.log(f, r.code, r.buf.length, JSON.stringify(head));
      if (r.code === 200 && head.trimStart().startsWith('[')) {
        fs.writeFileSync(dir + '/' + f, r.buf);
        console.log('  SAVED');
      }
    } catch (e) { console.log('ERR', f, e.message); }
  }
})();
