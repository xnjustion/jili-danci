/**
 * 管理员鉴权中间件
 * 令牌主体固定为 "admin:用户名"，与小程序用户令牌区分开，防止普通用户令牌访问管理接口
 */
const { verify } = require('../utils/token');
const { fail } = require('../utils/response');

function readToken(req) {
  const header = req.headers['x-token'] || req.headers['authorization'] || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return String(header).trim();
}

module.exports = function adminAuth(req, res, next) {
  const subject = verify(readToken(req));
  if (!subject || !subject.startsWith('admin:')) {
    return fail(res, '管理员登录已失效，请重新登录', 401);
  }
  req.admin = subject.slice(6);
  next();
};
