/**
 * 英语学习 API，由统一 Express 服务挂载到 /english-api。
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const dns = require('dns').promises;
const net = require('net');
const { verify: verifyToken } = require('./utils/token');
const { queryOne, execute } = require('./config/db');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const gzCache = new Map();

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 4 * 1024 * 1024) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (e) {
        reject(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

/* ----------------------------- 翻译引擎 ----------------------------- */

// 免费公益接口，无需密钥；逐句切片以避开 500 字节限制
async function translateMyMemory(text) {
  const chunks = splitText(text, 280);
  const out = [];
  const segments = [];
  for (const chunk of chunks) {
    const url = 'https://api.mymemory.translated.net/get?q=' +
      encodeURIComponent(chunk) + '&langpair=' + encodeURIComponent('en|zh-CN');
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('免费翻译接口返回 HTTP ' + r.status);
    const data = await r.json();
    const status = Number(data.responseStatus || 200);
    if (status >= 400) {
      const msg = (data.responseDetails || '').toString();
      throw new Error(msg.includes('QUERY LENGTH') ? '免费接口单次字数超限' : '免费翻译接口限流，请稍后再试或改用大模型');
    }
    const t = data?.responseData?.translatedText;
    if (!t) throw new Error('免费翻译接口没有返回译文');
    const dst = unescapeHtml(t);
    out.push(dst);
    segments.push({ src: chunk, dst });
  }
  return { text: out.join(' '), segments, engine: 'MyMemory 免费机器翻译' };
}

function splitText(text, maxLen) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const parts = clean.match(/[^.!?;]+[.!?;]*/g) || [clean];
  const chunks = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + p).length > maxLen && cur) {
      chunks.push(cur.trim());
      cur = '';
    }
    if (p.length > maxLen) {
      for (let i = 0; i < p.length; i += maxLen) chunks.push(p.slice(i, i + maxLen));
    } else {
      cur += p;
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks;
}

function unescapeHtml(s) {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

async function translateLlm(text, llm) {
  const baseUrl = (llm.baseUrl || '').replace(/\/+$/, '');
  const model = llm.model || '';
  const key = llm.apiKey || '';
  if (!baseUrl || !model || !key) throw new Error('大模型翻译还没配置完整：需要 Base URL、模型名和 API Key');
  const r = await fetch(baseUrl + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: '你是英语精读老师。把用户给出的英文翻译成准确、通顺、符合中文表达习惯的简体中文。保留原文的分段与句序，不要输出解释、注释或原文。' },
        { role: 'user', content: text },
      ],
    }),
    signal: AbortSignal.timeout(60000),
  });
  const raw = await r.text();
  if (!r.ok) {
    let detail = raw.slice(0, 200);
    try { detail = JSON.parse(raw)?.error?.message || detail; } catch (_) {}
    throw new Error('大模型接口返回 HTTP ' + r.status + '：' + detail);
  }
  let data;
  try { data = JSON.parse(raw); } catch (_) { throw new Error('大模型返回内容不是 JSON'); }
  const out = data?.choices?.[0]?.message?.content;
  if (!out) throw new Error('大模型没有返回译文');
  return { text: out.trim(), engine: model };
}

/* ------------------------------ 外刊新闻（RSS 代理） ------------------------------ */

const NEWS_FEEDS = [
  { name: 'Hacker News', url: 'https://hnrss.org/frontpage' },
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { name: 'Mashable', url: 'https://mashable.com/rss.xml' },
];
const NEWS_CACHE_FILE = path.join(__dirname, 'data', 'news_cache.json');
const NEWS_TTL = 6 * 3600 * 1000; // 6 小时

function decodeEntities(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, '');
}

function stripHtml(s) {
  return decodeEntities(String(s || '')
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n').trim();
}

function parseRss(xml, feedName) {
  const items = [];
  const re = /<(item|entry)[\s>][\s\S]*?<\/\1>/gi;
  let m;
  while ((m = re.exec(xml)) && items.length < 40) {
    const block = m[0];
    const pick = (tag) => {
      const r = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>', 'i');
      const r2 = new RegExp('<' + tag + '\\s+[^>]*href=["\']([^"\']+)["\'][^>]*>', 'i');
      const mm = block.match(r);
      if (mm) return decodeEntities(mm[1]);
      const mm2 = block.match(r2);
      return mm2 ? mm2[1] : '';
    };
    let link = pick('link');
    if (!link) {
      const lm = block.match(/<id[^>]*>([\s\S]*?)<\/id>/i);
      if (lm) link = decodeEntities(lm[1]);
    }
    const title = pick('title');
    const desc = pick('description') || pick('summary') || pick('content');
    const date = pick('pubDate') || pick('published') || pick('updated');
    let image = '';
    const mt = block.match(/<media:thumbnail\s+url=["']([^"']+)["']/i) ||
               block.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image/i) ||
               desc.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (mt) image = mt[1];
    if (title && link) {
      items.push({
        title: String(title).trim(),
        url: String(link).trim(),
        source: feedName,
        summary: stripHtml(desc).slice(0, 240),
        image: image || '',
        date: date ? new Date(date).toISOString() : '',
      });
    }
  }
  return items;
}

async function refreshNews() {
  const all = [];
  await Promise.all(NEWS_FEEDS.map(async (f) => {
    try {
      const r = await fetch(f.url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) return;
      const xml = await r.text();
      all.push(...parseRss(xml, f.name));
    } catch (_) { /* 某个源挂了不影响其他源 */ }
  }));
  all.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const fresh = all.slice(0, 14);
  fs.mkdirSync(path.dirname(NEWS_CACHE_FILE), { recursive: true });
  fs.writeFileSync(NEWS_CACHE_FILE, JSON.stringify({ at: Date.now(), items: fresh }), 'utf8');
  return fresh;
}

async function handleNews(res) {
  try {
    let cache = null;
    try { cache = JSON.parse(fs.readFileSync(NEWS_CACHE_FILE, 'utf8')); } catch (_) {}
    if (cache && Date.now() - Number(cache.at) < NEWS_TTL && cache.items && cache.items.length) {
      return sendJson(res, 200, { ok: true, stale: false, items: cache.items });
    }
    const fresh = await refreshNews();
    if (fresh.length) return sendJson(res, 200, { ok: true, stale: false, items: fresh });
    if (cache && cache.items) return sendJson(res, 200, { ok: true, stale: true, items: cache.items });
    sendJson(res, 200, { ok: false, error: '暂时抓不到新闻，请稍后再试', items: [] });
  } catch (e) {
    sendJson(res, 200, { ok: false, error: e.message, items: [] });
  }
}

async function handleArticle(res, url) {
  try {
    const r = await fetchExternal(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return sendJson(res, 502, { ok: false, error: '文章来源暂不可用' });
    const html = await readLimitedText(r, 3 * 1024 * 1024);
    const pm = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const ogm = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
                html.match(/<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i);
    const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let title = pm ? stripHtml(pm[1]) : (ogm ? unescapeHtml(ogm[1]) : (tm ? stripHtml(tm[1]) : ''));
    // 去掉站点后缀（"标题 - 站点名" / "标题 | 站点名"）
    title = String(title || '').replace(/\s*[-|–—]\s*[^-|–—]{1,40}$/, '').trim();
    if (!title) title = '未命名文章';
    // 优先抓 article/main 区域，减少导航噪音
    let bodyHtml = html;
    const am = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
               html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    if (am) bodyHtml = am[1];
    const pre = bodyHtml.replace(/<(script|style|nav|header|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
    const rawParas = [];
    const re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    let m;
    while ((m = re.exec(pre))) {
      const t = stripHtml(m[1]);
      if (t.length > 40) rawParas.push(t);
    }
    // 过滤导航/菜单噪音：短行、不含句号的、明显是栏目名的
    const navRe = /^(Sign up|Log in|Menu|Search|Expand|Reviews|Newsletter|Follow|Advertise|About|Contact|Privacy|Terms|Cookie)/i;
    const paras = rawParas.filter(t => {
      if (navRe.test(t)) return false;
      // 正常文章段落要么以句读结尾，要么足够长
      const ends = /[.!?]["')\]]?$/.test(t);
      return ends || t.length > 120;
    });
    // 长段按句子切成约 3 句一段，方便分页与翻译
    const chunks = [];
    for (const p of paras) {
      const sents = p.match(/[^.!?]+[.!?]+["')\]]?/g) || [p];
      let cur = '';
      for (const s of sents) {
        if ((cur + ' ' + s).trim().length > 360 && cur) { chunks.push(cur.trim()); cur = s; }
        else cur = (cur + ' ' + s).trim();
      }
      if (cur) chunks.push(cur);
      if (chunks.length > 80) break;
    }
    sendJson(res, 200, { ok: true, title, blocks: chunks });
  } catch (e) {
    sendJson(res, 200, { ok: false, error: '抓取失败：' + e.message });
  }
}

/* 在线查词兜底：离线词典没有的词，走有道 jsonapi */
const imgCache = new Map();
async function handleImg(res, url) {
  const u = String(url || '');
  try { await validatePublicHttps(u); } catch (_) { res.writeHead(400); return res.end('bad url'); }
  if (imgCache.has(u)) {
    const hit = imgCache.get(u);
    res.writeHead(200, { 'Content-Type': hit.type, 'Cache-Control': 'public, max-age=86400' });
    return res.end(Buffer.from(hit.b64, 'base64'));
  }
  try {
    const r = await fetchExternal(u, {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': u.split('/').slice(0, 3).join('/') + '/' },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) { res.writeHead(r.status); return res.end('upstream'); }
    const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!type.startsWith('image/')) { res.writeHead(415); return res.end('not an image'); }
    const buf = await readLimitedBuffer(r, 800000);
    imgCache.set(u, { type, b64: buf.toString('base64') });
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' });
    res.end(buf);
  } catch (e) {
    res.writeHead(502); res.end('img error');
  }
}

function isNonPublicIp(address) {
  const version = net.isIP(address);
  if (version === 4) {
    const [a, b, c] = address.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && [0, 2, 88, 168].includes(b)) ||
      (a === 198 && ([18, 19].includes(b) || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113);
  }
  if (version === 6) {
    const ip = address.toLowerCase();
    return ip === '::' || ip === '::1' || ip.startsWith('::ffff:') ||
      /^f[cd]/.test(ip) || /^fe[89ab]/.test(ip) || ip.startsWith('ff') || ip.startsWith('2001:db8:');
  }
  return true;
}

async function validatePublicHttps(value) {
  let url;
  try { url = new URL(String(value || '')); } catch (_) { throw new Error('网址格式无效'); }
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('只允许无凭据的 HTTPS 公网网址');
  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase().replace(/\.$/, '');
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) {
    throw new Error('不允许访问本机地址');
  }
  let addresses;
  if (net.isIP(hostname)) addresses = [hostname];
  else {
    if (!hostname.includes('.')) throw new Error('不允许访问内网主机名');
    addresses = (await dns.lookup(hostname, { all: true, verbatim: true })).map((item) => item.address);
  }
  if (!addresses.length || addresses.some(isNonPublicIp)) throw new Error('不允许访问内网或保留地址');
  return url;
}

async function fetchExternal(value, options = {}, maxRedirects = 3) {
  let url = await validatePublicHttps(value);
  for (let attempt = 0; attempt <= maxRedirects; attempt += 1) {
    const response = await fetch(url, { ...options, redirect: 'manual' });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    if (response.body) await response.body.cancel().catch(() => {});
    if (!location || attempt === maxRedirects) throw new Error('来源重定向次数过多');
    url = await validatePublicHttps(new URL(location, url).toString());
  }
  throw new Error('来源重定向次数过多');
}

async function readLimitedBuffer(response, maxBytes) {
  const declared = Number(response.headers.get('content-length') || 0);
  if (declared > maxBytes) { if (response.body) await response.body.cancel(); throw new Error('来源内容过大'); }
  if (!response.body) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { await reader.cancel(); throw new Error('来源内容过大'); }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks, size);
}

async function readLimitedText(response, maxBytes) {
  return (await readLimitedBuffer(response, maxBytes)).toString('utf8');
}

/* 在线查词兜底：离线词典没有的词，走有道 jsonapi */
const dictCache = new Map();
async function handleDict(res, word) {
  const w = (word || '').toString().trim().toLowerCase();
  if (!w) return sendJson(res, 400, { ok: false, error: 'empty' });
  if (dictCache.has(w)) return sendJson(res, 200, { ok: true, entry: dictCache.get(w) });
  try {
    const r = await fetch('https://dict.youdao.com/jsonapi?q=' + encodeURIComponent(w), {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://dict.youdao.com/' },
      signal: AbortSignal.timeout(10000),
    });
    const data = await r.json();
    const entry = data?.ec?.word?.[0];
    const phonetic = entry?.usphone || entry?.ukphone || '';
    const zh = entry ? (entry.trs || []).flatMap(t =>
      (t.tr || []).flatMap(x => (x.l && x.l.i) || [])
    ).join('\n') : '';
    const out = { w: w, p: phonetic, t: zh, en: '' };
    if (zh || entry?.definition) {
      dictCache.set(w, out);
      sendJson(res, 200, { ok: true, entry: out });
      return;
    }
    // 专有名词本地没收录：MyMemory 可能直译、也可能原样返回；原样返回也算兜底结果，
    // 前端会显示「专名暂无中文释义」并允许用户收进生词本
    try {
      const zh2 = (await translateMyMemory(w)).text;
      if (zh2 && zh2.trim()) {
        out.t = zh2.trim();
        if (out.t.toLowerCase() === w) out.t = '';
        dictCache.set(w, out);
        sendJson(res, 200, { ok: true, entry: out });
        return;
      }
    } catch (_) {}
    sendJson(res, 200, { ok: true, entry: out });
  } catch (e) {
    sendJson(res, 200, { ok: false, error: e.message });
  }
}

// 长文 TTS：有道真人发音优先，失败时改用 Google TTS；结果做短时缓存
const ttsCache = new Map();
const TTS_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function fetchYoudaoTts(text, accent) {
  const r = await fetch('https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(text) + '&type=' + accent, {
    headers: { 'User-Agent': TTS_UA, 'Referer': 'https://dict.youdao.com/', Accept: '*/*' },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error('youdao ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 1000) throw new Error('youdao empty audio');
  return buf;
}

async function fetchGoogleTts(text) {
  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&q=' +
    encodeURIComponent(text) + '&tl=en&client=tw-ob';
  const r = await fetch(url, {
    headers: { 'User-Agent': TTS_UA, Accept: '*/*' },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error('google ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 1000) throw new Error('google empty audio');
  return buf;
}

async function handleTts(req, res, params) {
  const getParam = (key) => typeof params?.get === 'function' ? params.get(key) : params?.[key];
  const text = (getParam('text') || '').toString().trim();
  const accent = getParam('accent') === 'uk' ? 2 : 1;
  if (!text) { res.writeHead(400); return res.end('empty'); }
  if (text.length > 400) { res.writeHead(400); return res.end('too long'); }

  const cacheKey = accent + '|' + text;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' });
    return res.end(cached);
  }

  let buf = null;
  try {
    buf = await fetchYoudaoTts(text, accent);
  } catch (_) {
    try {
      buf = await fetchGoogleTts(text);
    } catch (_) {
      try {
        const words = text.split(/\s+/);
        buf = await fetchYoudaoTts(words.slice(0, Math.max(1, Math.floor(words.length / 2))).join(' ') || text, accent);
      } catch (e) {
        res.writeHead(502); return res.end('tts error: ' + e.message);
      }
    }
  }

  if (ttsCache.size > 300) ttsCache.clear();
  ttsCache.set(cacheKey, buf);
  res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' });
  res.end(buf);
}

const exampleCache = new Map();

function joinWords(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(joinWords).join('');
  if (Array.isArray(node.word)) return node.word.map(joinWords).join('');
  return node.content || '';
}

async function handleExamples(req, res, word) {
  const w = (word || '').toString().trim().replace(/\s+/g, ' ');
  if (!w) return sendJson(res, 400, { ok: false, error: '缺少单词' });
  if (exampleCache.has(w.toLowerCase())) {
    return sendJson(res, 200, { ok: true, examples: exampleCache.get(w.toLowerCase()) });
  }
  try {
    const r = await fetch('https://dict.youdao.com/jsonapi?q=' + encodeURIComponent(w), {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://dict.youdao.com/' },
      signal: AbortSignal.timeout(15000),
    });
    const raw = await r.text();
    let data;
    try { data = JSON.parse(raw); } catch (_) { data = null; }
    const pairs = data?.blng_sents_part?.['sentence-pair'] || [];
    const examples = pairs.slice(0, 3).map(p => ({
      en: (p.sentence || joinWords(p['sentence-en']) || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
      zh: (p['sentence-translation'] || joinWords(p['sentence-zh']) || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
    })).filter(x => x.en && x.zh);
    if (examples.length) exampleCache.set(w.toLowerCase(), examples);
    sendJson(res, 200, { ok: true, examples });
  } catch (e) {
    sendJson(res, 200, { ok: false, error: '例句获取失败：' + (e.message || '网络错误'), examples: [] });
  }
}

const wordCache = new Map();

// 单词详情：中文释义 + 音标 + 英文释义（dictionaryapi）+ 两条带译文的例句（有道）
async function handleWordDetail(req, res, word) {
  const w = (word || '').toString().trim().toLowerCase();
  if (!w) return sendJson(res, 400, { ok: false, error: '缺少单词' });
  if (wordCache.has(w)) return sendJson(res, 200, { ok: true, entry: wordCache.get(w) });

  const [yd, dd, dm] = await Promise.allSettled([
    fetch('https://dict.youdao.com/jsonapi?q=' + encodeURIComponent(w), {
      headers: { 'User-Agent': TTS_UA, 'Referer': 'https://dict.youdao.com/' },
      signal: AbortSignal.timeout(12000),
    }).then((r) => r.text()),
    fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w), {
      signal: AbortSignal.timeout(12000),
    }).then((r) => (r.ok ? r.json() : null)),
    fetch('https://api.datamuse.com/words?sp=' + encodeURIComponent(w) + '&md=d', {
      signal: AbortSignal.timeout(12000),
    }).then((r) => (r.ok ? r.json() : null)),
  ]);

  let phonetic = '';
  let zh = '';
  let examples = [];
  let eeDefs = [];

  // Datamuse 提供 WordNet 释义，按常用度排序且每条形如 "adj\t完整句子"，可读性最好，优先使用
  const POS_MAP = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', u: '' };
  if (dm.status === 'fulfilled' && Array.isArray(dm.value)) {
    const hit = dm.value.find((x) => (x.word || '').toLowerCase() === w);
    const raw = (hit && Array.isArray(hit.defs)) ? hit.defs : [];
    eeDefs = raw
      .map((s) => {
        const i = String(s).indexOf('\t');
        const tag = i >= 0 ? String(s).slice(0, i).trim() : '';
        const text = i >= 0 ? String(s).slice(i + 1).trim() : String(s).trim();
        return { pos: POS_MAP[tag] !== undefined ? POS_MAP[tag] : tag, text };
      })
      .filter((d) => d.text.length > 12 && !/(obsolete|archaic|surname|letter|phonetic alphabet)/i.test(d.text))
      .slice(0, 2);
  }

  if (yd.status === 'fulfilled') {
    try {
      const data = JSON.parse(yd.value);
      const ec = data?.ec?.word?.[0];
      phonetic = ec?.usphone || ec?.ukphone || '';
      if (ec) {
        zh = (ec.trs || [])
          .flatMap((t) => (t.tr || []).flatMap((x) => (x.l && x.l.i) || []))
          .join('\n')
          .trim();
      }
      // ee 段来自 WordNet，英文释义质量明显好于其他来源（word 可能是对象也可能是数组）
      const ee = data?.ee;
      const eeWord = ee ? (Array.isArray(ee.word) ? ee.word[0] : ee.word) : null;
      if (!eeDefs.length && eeWord) {
        eeDefs = (eeWord.trs || [])
          .map((t) => ({ pos: t.pos || '', text: (t.tr || []).map((x) => (x.l && x.l.i) || '').join(' ').trim() }))
          .filter((d) => d.text.length > 8)
          .slice(0, 2);
      }
      const pairs = data?.blng_sents_part?.['sentence-pair'] || [];
      // 取最短的两句，更适合学习
      examples = pairs
        .map((p) => ({
          en: (p.sentence || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
          zh: (p['sentence-translation'] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
        }))
        .filter((x) => x.en && x.zh && x.en.length > 8)
        .sort((a, b) => a.en.length - b.en.length)
        .slice(0, 2);
    } catch (_) { /* 有道返回异常时忽略，靠 dictionaryapi 兜底 */ }
  }

  let defs = eeDefs;
  if (!defs.length && dd.status === 'fulfilled' && Array.isArray(dd.value)) {
    const entries = dd.value;
    if (!phonetic) phonetic = String(entries[0]?.phonetic || '').replace(/\//g, '');
    const pool = [];
    for (const e of entries) {
      for (const m of e.meanings || []) {
        for (const d of (m.definitions || []).slice(0, 2)) {
          if (d && d.definition && d.definition.length > 15) {
            pool.push({ pos: m.partOfSpeech || '', text: d.definition.trim() });
          }
        }
      }
    }
    // 优先展示信息量大的释义，避免只拿到 "Easy to use." 这类短义项
    defs = pool.sort((a, b) => b.text.length - a.text.length).slice(0, 2);
  }

  const entry = { w, p: phonetic, t: zh, defs, examples };

  // 有道偶尔抽风（音标/中文为空），此时用 dictionaryapi 音标 + 机翻英文释义兜底
  if (!entry.p && dd.status === 'fulfilled' && Array.isArray(dd.value)) {
    entry.p = String(dd.value[0]?.phonetic || '').replace(/\//g, '');
  }
  if (!entry.t && defs.length) {
    try {
      const tr = await translateMyMemory(defs[0].text);
      if (tr && tr.text) entry.t = '（机翻）' + tr.text;
    } catch (_) { /* 兜底失败就留空，前端展示词典释义 */ }
  }

  // 只缓存完整结果，避免把缺音标/缺中文的残次数据固化下来
  if (entry.p && entry.t && defs.length && examples.length) {
    if (wordCache.size > 500) wordCache.clear();
    wordCache.set(w, entry);
  }
  return sendJson(res, 200, { ok: true, entry });
}

async function handleTranslate(req, res) {  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return sendJson(res, 400, { ok: false, error: e.message });
  }
  const text = (body.text || '').toString();
  if (!text.trim()) return sendJson(res, 400, { ok: false, error: '没有可翻译的文本' });
  if (text.length > 6000) return sendJson(res, 400, { ok: false, error: '单次翻译最多 6000 字符，请分段翻译' });

  try {
    const engine = body.engine === 'llm' ? 'llm' : 'mymemory';
    const result = engine === 'llm'
      ? await translateLlm(text, body.llm || {})
      : await translateMyMemory(text);
    sendJson(res, 200, { ok: true, ...result });
  } catch (e) {
    const msg = e.name === 'TimeoutError' ? '翻译接口超时，请检查网络后重试' : (e.message || '翻译失败');
    sendJson(res, 200, { ok: false, error: msg });
  }
}

function xmlText(xml) {
  return String(xml || '').replace(/<w:tab\b[^>]*\/>/g, '\t').replace(/<w:(?:br|cr)\b[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n\n').replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n/g, '\n\n').trim();
}

function docxText(buffer) {
  const eocd = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error('DOCX 文件格式无效');
  const count = buffer.readUInt16LE(eocd + 10);
  let pos = buffer.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(pos + 10), packed = buffer.readUInt32LE(pos + 20);
    const nameLen = buffer.readUInt16LE(pos + 28), extraLen = buffer.readUInt16LE(pos + 30), commentLen = buffer.readUInt16LE(pos + 32);
    const name = buffer.toString('utf8', pos + 46, pos + 46 + nameLen);
    const local = buffer.readUInt32LE(pos + 42);
    if (name === 'word/document.xml') {
      const ln = buffer.readUInt16LE(local + 26), le = buffer.readUInt16LE(local + 28);
      const start = local + 30 + ln + le;
      const data = buffer.subarray(start, start + packed);
      const xml = method === 8 ? zlib.inflateRawSync(data).toString('utf8') : data.toString('utf8');
      return xmlText(xml);
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('DOCX 文档中没有找到正文');
}

function xlsxRows(buffer) {
  const eocd = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error('XLSX 文件格式无效');
  const count = buffer.readUInt16LE(eocd + 10); let pos = buffer.readUInt32LE(eocd + 16); const files = {};
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(pos + 10), packed = buffer.readUInt32LE(pos + 20), nameLen = buffer.readUInt16LE(pos + 28), extraLen = buffer.readUInt16LE(pos + 30), commentLen = buffer.readUInt16LE(pos + 32), name = buffer.toString('utf8', pos + 46, pos + 46 + nameLen), local = buffer.readUInt32LE(pos + 42);
    if (/^(xl\/sharedStrings.xml|xl\/worksheets\/sheet\d+\.xml)$/.test(name)) { const ln = buffer.readUInt16LE(local + 26), le = buffer.readUInt16LE(local + 28), start = local + 30 + ln + le, data = buffer.subarray(start, start + packed); files[name] = (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8'); }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  const decode = s => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  const shared = [...(files['xl/sharedStrings.xml'] || '').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m => [...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => decode(x[1])).join(''));
  const sheet = files['xl/worksheets/sheet1.xml']; if (!sheet) throw new Error('XLSX 中没有可读取的工作表');
  const rows = [...sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(r => [...r[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)].map(c => { const type = (c[1].match(/\bt="([^"]+)"/) || [])[1], v = (c[2].match(/<v\b[^>]*>([\s\S]*?)<\/v>/) || [])[1] || '', inline = [...c[2].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => decode(x[1])).join(''); return type === 's' ? shared[Number(v)] || '' : type === 'inlineStr' ? inline : decode(v); }));
  return rows;
}

function pdfText(buffer) {
  const source = buffer.toString('latin1');
  const streams = [];
  const re = /<<(.*?)>>\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = re.exec(source))) {
    let data = Buffer.from(match[2], 'latin1');
    if (/\/FlateDecode/.test(match[1])) { try { data = zlib.inflateSync(data); } catch (_) { try { data = zlib.inflateRawSync(data); } catch (_) { continue; } } }
    streams.push(data.toString('latin1'));
  }
  const out = [];
  for (const stream of streams) {
    const textOps = stream.match(/\((?:\\.|[^\\)])*\)\s*Tj|<[0-9a-f\s]+>\s*Tj|\[(?:.|\n)*?\]\s*TJ/gi) || [];
    for (const op of textOps) {
      const strings = op.match(/\((?:\\.|[^\\)])*\)/g) || [];
      for (const s of strings) out.push(s.slice(1, -1).replace(/\\([()\\])/g, '$1').replace(/\\n/g, '\n').replace(/\\r/g, ' '));
      const hexStrings = op.match(/<([0-9a-f]{4,})>/gi) || [];
      for (const h of hexStrings) {
        let bytes = Buffer.from(h.slice(1, -1).replace(/\s/g, '').replace(/>$/, ''), 'hex');
        if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) bytes = bytes.subarray(2).swap16();
        out.push(bytes.toString('utf8'));
      }
    }
  }
  return out.join(' ').replace(/\s+/g, ' ').trim();
}

async function recognizeImage(imageBase64, mime, llm) {
  const baseUrl = (llm.baseUrl || '').replace(/\/+$/, ''), model = llm.model || '', key = llm.apiKey || '';
  if (!baseUrl || !model || !key) throw new Error('图片识别需要先配置支持视觉识别的大模型');
  const r = await fetch(baseUrl + '/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ model, temperature: 0.1, messages: [{ role: 'user', content: [
      { type: 'text', text: '请识别图片中的英文内容，按原有段落输出纯文本。保留英文标点，不要翻译，不要添加说明。' },
      { type: 'image_url', image_url: { url: `data:${mime};base64,${imageBase64}` } }
    ] }] }), signal: AbortSignal.timeout(90000)
  });
  const raw = await r.text();
  if (!r.ok) throw new Error('图片识别服务返回 HTTP ' + r.status + '：' + raw.slice(0, 160));
  const data = JSON.parse(raw), text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('图片识别没有返回文字');
  return text.trim();
}

async function handleImport(req, res) {
  try {
    const { name = '', base64 = '', mime = '', llm = {} } = req.body || {};
    if (!base64 || base64.length > 10 * 1024 * 1024) return sendJson(res, 400, { ok: false, error: '文件为空或超过 7 MB，请压缩后重试' });
    const buffer = Buffer.from(base64, 'base64');
    const ext = path.extname(name).toLowerCase();
    let text = '';
    if (ext === '.txt' || ext === '.md' || ext === '.json' || ext === '.csv') text = buffer.toString('utf8');
    else if (ext === '.docx') text = docxText(buffer);
    else if (ext === '.xlsx') text = JSON.stringify(xlsxRows(buffer));
    else if (ext === '.pdf') text = pdfText(buffer);
    else if (/^image\//.test(mime) || /\.(png|jpe?g|webp|bmp)$/i.test(name)) text = await recognizeImage(base64, mime || 'image/jpeg', llm);
    else return sendJson(res, 400, { ok: false, error: '支持 TXT、CSV、JSON、MD、XLSX、DOCX、PDF 和图片' });
    if (!text) return sendJson(res, 422, { ok: false, error: ext === '.pdf' ? 'PDF 未提取到可选文本；扫描版 PDF 请截图后以图片导入并使用 AI 识别' : '没有识别到可阅读的文本' });
    if (text.length > 60000) text = text.slice(0, 60000);
    sendJson(res, 200, { ok: true, title: path.basename(name, ext) || '导入文章', text });
  } catch (e) {
    sendJson(res, 200, { ok: false, error: e.message || '文件识别失败' });
  }
}

async function handleSpeech(req, res) {
  try {
    const { base64 = '', llm = {}, fileName = 'speech.mp3' } = req.body || {};
    const baseUrl = (llm.baseUrl || '').replace(/\/+$/, ''), key = llm.apiKey || '';
    if (!baseUrl || !key) return sendJson(res, 400, { ok: false, error: '语音识别需要配置 AI Base URL 和 API Key' });
    if (!base64 || base64.length > 10 * 1024 * 1024) return sendJson(res, 400, { ok: false, error: '录音为空或超过限制，请缩短录音后重试' });
    const audio = Buffer.from(base64, 'base64');
    const form = new FormData();
    form.set('model', llm.speechModel || 'whisper-1');
    form.set('file', new Blob([audio], { type: 'audio/mpeg' }), fileName);
    const response = await fetch(baseUrl + '/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: form, signal: AbortSignal.timeout(90000) });
    const raw = await response.text();
    if (!response.ok) throw new Error('语音识别服务返回 HTTP ' + response.status + '：' + raw.slice(0, 180));
    const result = JSON.parse(raw);
    if (!result.text) throw new Error('语音识别没有返回文字');
    sendJson(res, 200, { ok: true, text: result.text.trim() });
  } catch (e) { sendJson(res, 200, { ok: false, error: e.message || '语音识别失败' }); }
}


/* --------------------------- 英语学习进度持久化 --------------------------- */

// 解析当前用户：优先令牌里的 openid；未登录时用前端带来的匿名设备标识兜底，保证换设备前进度不丢。
function resolveEnglishUser(req) {
  const header = req.headers['x-token'] || req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : String(header).trim();
  const openid = verifyToken(token);
  if (openid) return openid;
  const anon = String(req.body?.deviceId || req.query?.deviceId || '').trim().slice(0, 64);
  return anon ? `anon_${anon}` : 'anon_default';
}

async function handleProgressGet(req, res) {
  const openid = resolveEnglishUser(req);
  try {
    const row = await queryOne('SELECT `library_name`, `progress`, `update_time` FROM `english_progress` WHERE `openid` = ? LIMIT 1', [openid]);
    if (!row) return sendJson(res, 200, { ok: true, progress: null, libraryName: '' });
    let progress = null;
    try { progress = row.progress ? JSON.parse(row.progress) : null; } catch (_) { progress = null; }
    sendJson(res, 200, { ok: true, progress, libraryName: row.library_name || '', updateTime: row.update_time });
  } catch (e) {
    sendJson(res, 200, { ok: false, error: e.message, progress: null });
  }
}

async function handleProgressSave(req, res) {
  const openid = resolveEnglishUser(req);
  const body = req.body || {};
  const libraryName = String(body.libraryName || '').slice(0, 50);
  const progress = body.progress && typeof body.progress === 'object' ? body.progress : null;
  if (!progress) return sendJson(res, 400, { ok: false, error: '缺少学习进度数据' });
  const progressText = JSON.stringify(progress);
  if (progressText.length > 2 * 1024 * 1024) return sendJson(res, 400, { ok: false, error: '学习记录过大' });
  try {
    const existing = await queryOne('SELECT `id` FROM `english_progress` WHERE `openid` = ? LIMIT 1', [openid]);
    if (existing) {
      await execute('UPDATE `english_progress` SET `library_name` = ?, `progress` = ? WHERE `id` = ?', [libraryName, progressText, existing.id]);
    } else {
      await execute('INSERT INTO `english_progress` (`openid`, `library_name`, `progress`) VALUES (?, ?, ?)', [openid, libraryName, progressText]);
    }
    sendJson(res, 200, { ok: true, saved: true });
  } catch (e) {
    sendJson(res, 200, { ok: false, error: e.message });
  }
}

module.exports = function mountEnglishApi(app) {
  app.get('/english-api/health', (req, res) => sendJson(res, 200, { ok: true }));
  app.post('/english-api/translate', handleTranslate);
  app.post('/english-api/import', handleImport);
  app.post('/english-api/speech', handleSpeech);
  app.get('/english-api/examples', (req, res) => handleExamples(req, res, req.query.w));
  app.get('/english-api/word', (req, res) => handleWordDetail(req, res, req.query.w));
  app.get('/english-api/tts', (req, res) => handleTts(req, res, req.query));
  app.get('/english-api/news', (req, res) => handleNews(res));
  app.get('/english-api/article', (req, res) => handleArticle(res, req.query.url));
  app.get('/english-api/dict', (req, res) => handleDict(res, req.query.w));
  app.get('/english-api/img', (req, res) => handleImg(res, req.query.url));
  app.get('/english-api/progress', handleProgressGet);
  app.post('/english-api/progress', handleProgressSave);
};
