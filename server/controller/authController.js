/**
 * 登录：小程序 uni.login 拿 code -> 换 openid -> 下发令牌
 * 未配置 WX_APPID/WX_SECRET 且 DEV_MODE=true 时，用 code 生成虚拟 openid，方便本地调试
 */
const config = require('../config');
const { md5, sign } = require('../utils/token');
const { ok, fail } = require('../utils/response');

async function code2openid(code) {
  if (!config.wx.appid || !config.wx.secret) return null;
  const url =
    'https://api.weixin.qq.com/sns/jscode2session' +
    `?appid=${encodeURIComponent(config.wx.appid)}` +
    `&secret=${encodeURIComponent(config.wx.secret)}` +
    `&js_code=${encodeURIComponent(code)}` +
    '&grant_type=authorization_code';
  const resp = await fetch(url);
  const data = await resp.json();
  if (data.errcode) throw new Error(`微信登录失败：${data.errcode} ${data.errmsg}`);
  return data.openid;
}

async function login(req, res) {
  const code = String(req.body.code || '').trim();
  if (!code) return fail(res, '缺少 code 参数');

  let openid = await code2openid(code);

  if (!openid) {
    if (!config.devMode) return fail(res, '服务端未配置微信 appid/secret，无法登录');
    // 调试模式：同一台设备多次登录会拿到同一个虚拟 openid
    openid = `dev_${md5(code).slice(0, 20)}`;
  }

  console.log('[auth] login succeeded');

  return ok(res, { openid, token: sign(openid), dev: config.devMode && !config.wx.appid });
}

module.exports = { login };
