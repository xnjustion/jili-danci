/**
 * 轻量令牌：openid + md5(openid + salt)
 * 无状态、无需额外依赖，小程序端只要原样带回即可
 */
const crypto = require('crypto');
const config = require('../config');

const md5 = (str) => crypto.createHash('md5').update(String(str)).digest('hex');

function sign(openid) {
  const sig = md5(`${openid}|${config.tokenSalt}`);
  return `${openid}.${sig}`;
}

/** 校验令牌，成功返回 openid，失败返回 null */
function verify(token) {
  if (!token || typeof token !== 'string') return null;
  const idx = token.lastIndexOf('.');
  if (idx <= 0) return null;
  const openid = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expect = md5(`${openid}|${config.tokenSalt}`);
  return sig === expect ? openid : null;
}

module.exports = { md5, sign, verify };
