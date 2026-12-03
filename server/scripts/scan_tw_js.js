const https = require('https');
const fs = require('fs');
const home = fs.readFileSync(process.env.TEMP + '/tw_home.html', 'utf8');
const js = [...new Set([...home.matchAll(/\/_nuxt\/[A-Za-z0-9_\-]+\.js/g)].map(m => m[0]))];
function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'node' }, timeout: 20000 }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ code: res.statusCode, body: d }));
    }).on('error', reject);
  });
}
(async () => {
  for (const j of js) {
    try {
      const r = await get('https://typewords.cc' + j);
      if (/dicts\/en\/word|RESOURCE_URL|resourcePath|static\//.test(r.body)) {
        const m = r.body.match(/https?:\/\/[a-z0-9.\-]+/g);
        console.log('HIT', j, 'len', r.body.length, m ? [...new Set(m)].slice(0, 8) : '');
      }
    } catch (e) { console.log('ERR', j, e.message); }
  }
})();
