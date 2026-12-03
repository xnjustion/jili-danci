/**
 * 反馈建议：同一 openid 每天最多提交 5 条，防止刷接口
 */
const { queryOne, execute } = require('../config/db');
const { ok, fail } = require('../utils/response');

async function create(req, res) {
  const content = String(req.body.content || '').trim();
  if (!content) return fail(res, '请先填写反馈内容');
  if (content.length > 2000) return fail(res, '反馈内容请控制在 2000 字以内');

  const today = await queryOne(
    'SELECT COUNT(*) AS total FROM `feedback` WHERE `openid` = ? AND `create_time` >= CURDATE()',
    [req.openid]
  );
  if (today.total >= 5) return fail(res, '今天已提交 5 条反馈，请明天再来');

  const r = await execute(
    'INSERT INTO `feedback` (`openid`, `content`) VALUES (?, ?)',
    [req.openid, content]
  );
  return ok(res, { id: r.insertId }, '感谢反馈，我们会尽快处理');
}

module.exports = { create };
