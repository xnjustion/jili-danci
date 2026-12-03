const https = require('https');
const fs = require('fs');
const home = fs.readFileSync(process.env.TEMP + '/tw_home.html', 'utf8');
const js = [...new Set([...home.matchAll(/\/_nuxt\/[A-Za-z0-9_\-]+\.js/g)].map(m => m[0]))];
function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'node' }, timeout: 20000 }, res => {
      let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve({code:res.statusCode,body:d}));
    }).on('error', reject);
  });
}
(async () => {
  for (const j of js) {
    try {
      const r = await get('https://typewords.cc' + j);
      if (r.body.includes('files.typewords.cc') || r.body.includes('files\\.typewords')) {
        const idxs = [...r.body.matchAll(/files\.typewords\.cc/gi)].map(m => m.index);
        for (const i of idxs) {
          console.log(j, '=>', r.body.slice(Math.max(0,i-120), i+120).replace(/\n/g,' '));
        }
      }
    } catch (e) {}
  }
})();
