/**
 * 鉴权中间件
 * - requireAuth：必须携带令牌，解析结果挂到 req.openid
 * - optionalAuth：有令牌就解析，没有也放行（用于详情页判断「是否已收藏」）
 */
const { verify } = require('../utils/token');
const { fail } = require('../utils/response');

function readToken(req) {
  const header = req.headers['x-token'] || req.headers['authorization'] || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return String(header).trim();
}

function requireAuth(req, res, next) {
  const openid = verify(readToken(req));
  if (!openid) return fail(res, '登录已失效，请重新进入小程序', 401);
  req.openid = openid;
  next();
}

function optionalAuth(req, res, next) {
  req.openid = verify(readToken(req)) || null;
  next();
}

module.exports = { requireAuth, optionalAuth };
