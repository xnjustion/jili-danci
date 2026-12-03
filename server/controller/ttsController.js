/**
 * 英文发音代理
 * 前端把话筒点击的英文短语发到这里，后端代为请求在线 TTS 并回传 mp3。
 * 之所以走后端：直接在前端请求会被对方按 Referer 拒绝，服务端无 Referer 校验，返回的是标准 mp3。
 * GET /api/tts?text=Master%20Element
 */
const { fail } = require('../utils/response');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const MAX_TEXT = 400;

async function tts(req, res) {
  const text = String(req.query.text || '').replace(/\s+/g, ' ').trim();
  if (!text) return fail(res, '缺少 text 参数');
  if (text.length > MAX_TEXT) return fail(res, '文本过长');

  const url =
    'https://fanyi.baidu.com/gettts?lan=en&spd=3&source=web&text=' + encodeURIComponent(text);

  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': UA, Referer: 'https://fanyi.baidu.com/' },
      signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) return fail(res, '发音服务暂不可用');
    const buf = Buffer.from(await r.arrayBuffer());
    const head = buf.slice(0, 2);
    // mp3 帧头：ID3(4944) 或 FFEx/FFFx
    const isMp3 = (head[0] === 0x49 && head[1] === 0x44) || head[0] === 0xff;
    if (!isMp3) return fail(res, '发音服务返回异常数据');
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.end(buf);
  } catch (e) {
    return fail(res, '发音服务暂不可用');
  }
}

module.exports = { tts };
