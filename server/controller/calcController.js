/**
 * 计算器历史记录：保存、我的记录、删除
 * 计算本身在前端本地完成（零延迟、离线可用），这里只做记录留存
 */
const { query, queryOne, execute } = require('../config/db');
const { ok, fail } = require('../utils/response');
const { parsePaging, listResult } = require('../utils/paging');

const MAX_TEXT = 2000;

async function save(req, res) {
  const type = String(req.body.type || '').trim();
  if (!type) return fail(res, '缺少计算类型');

  let { content, result } = req.body;
  if (content && typeof content === 'object') content = JSON.stringify(content);
  if (result && typeof result === 'object') result = JSON.stringify(result);
  content = String(content || '').slice(0, MAX_TEXT);
  result = String(result || '').slice(0, MAX_TEXT);

  const r = await execute(
    'INSERT INTO `calc_history` (`openid`, `type`, `content`, `result`) VALUES (?, ?, ?, ?)',
    [req.openid, type.slice(0, 50), content, result]
  );

  return ok(res, { id: r.insertId });
}

async function list(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const type = String(req.query.type || '').trim();

  const where = ['`openid` = ?'];
  const params = [req.openid];
  if (type) {
    where.push('`type` = ?');
    params.push(type);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`calc_history\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT `id`, `type`, `content`, `result`, `create_time` FROM `calc_history` ' +
      `${whereSql} ORDER BY ` + '`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function remove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const r = await execute(
    'DELETE FROM `calc_history` WHERE `id` = ? AND `openid` = ?',
    [id, req.openid]
  );
  if (!r.affectedRows) return fail(res, '记录不存在或无权删除', 404);
  return ok(res, null, '已删除');
}

module.exports = { save, list, remove };
