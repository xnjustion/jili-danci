/**
 * 电工资料接口：分类、列表、详情
 * 「是否已收藏」在详情接口里由 optionalAuth 判断，避免前端再发一次请求
 */
const { query, queryOne } = require('../config/db');
const { ok, fail } = require('../utils/response');
const { parsePaging, listResult } = require('../utils/paging');

async function categories(req, res) {
  const rows = await query(
    'SELECT `category`, COUNT(*) AS `count` FROM `electric_doc` ' +
      'GROUP BY `category` ORDER BY `count` DESC'
  );
  return ok(res, rows);
}

async function list(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const category = String(req.query.category || '').trim();
  const keyword = String(req.query.keyword || '').trim();

  const where = [];
  const params = [];
  if (category) {
    where.push('`category` = ?');
    params.push(category);
  }
  if (keyword) {
    where.push('`title` LIKE ?');
    params.push(`%${keyword}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`electric_doc\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT `id`, `title`, `category`, `cover`, `sort`, `create_time` FROM `electric_doc` ' +
      `${whereSql} ORDER BY ` + '`sort` DESC, `id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function detail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const row = await queryOne('SELECT * FROM `electric_doc` WHERE `id` = ?', [id]);
  if (!row) return fail(res, '资料不存在或已下架', 404);

  let collected = false;
  if (req.openid) {
    const c = await queryOne(
      'SELECT `id` FROM `user_collect` WHERE `openid` = ? AND `type` = ? AND `target_id` = ?',
      [req.openid, 'doc', id]
    );
    collected = !!c;
  }

  return ok(res, { ...row, collected });
}

module.exports = { categories, list, detail };
