/**
 * 管理员登录与改密
 * 登录后把历史 MD5 密码升级为带随机盐的 PBKDF2 哈希；列宽保持兼容。
 */
const { queryOne, execute } = require('../../config/db');
const { sign } = require('../../utils/token');
const { hashPassword, verifyPassword } = require('../../utils/adminPassword');
const { ok, fail } = require('../../utils/response');

async function login(req, res) {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!username || !password) return fail(res, '请输入账号和密码');

  const user = await queryOne('SELECT * FROM `admin_user` WHERE `username` = ?', [username]);
  if (!user) {
    return fail(res, '账号或密码错误');
  }
  const checked = await verifyPassword(password, user.password);
  if (!checked.valid) return fail(res, '账号或密码错误');
  if (checked.needsRehash) await execute('UPDATE `admin_user` SET `password` = ? WHERE `id` = ?', [await hashPassword(password), user.id]);

  const subject = `admin:${username}`;
  return ok(res, { token: sign(subject), username });
}

async function changePassword(req, res) {
  const oldPassword = String(req.body.old_password || '');
  const newPassword = String(req.body.new_password || '');
  if (newPassword.length < 6) return fail(res, '新密码至少 6 位');

  const user = await queryOne('SELECT * FROM `admin_user` WHERE `username` = ?', [req.admin]);
  if (!user || !(await verifyPassword(oldPassword, user.password)).valid) {
    return fail(res, '原密码不正确');
  }

  await execute('UPDATE `admin_user` SET `password` = ? WHERE `id` = ?', [await hashPassword(newPassword), user.id]);
  return ok(res, null, '密码已修改，下次登录请使用新密码');
}

module.exports = { login, changePassword };
