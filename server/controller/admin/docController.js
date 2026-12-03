/**
 * 电工资料后台管理：分页列表、新增、修改、删除
 * content 支持 HTML，后台用文本域编辑；删除时同步清理收藏
 */
const { query, queryOne, execute } = require('../../config/db');
const { ok, fail } = require('../../utils/response');
const { parsePaging, listResult } = require('../../utils/paging');

const FIELDS = ['title', 'category', 'content', 'cover', 'sort'];
const LIMITS = { title: 150, category: 50, content: 200000, cover: 255, sort: 99999 };

async function list(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const keyword = String(req.query.keyword || '').trim();
  const category = String(req.query.category || '').trim();

  const where = [];
  const params = [];
  if (keyword) {
    where.push('`title` LIKE ?');
    params.push(`%${keyword}%`);
  }
  if (category) {
    where.push('`category` = ?');
    params.push(category);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`electric_doc\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT `id`, `title`, `category`, `cover`, `sort`, `create_time` FROM `electric_doc` ' +
      `${whereSql} ORDER BY ` + '`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

function pick(body) {
  const data = {};
  FIELDS.forEach((f) => {
    if (body[f] !== undefined) {
      if (f === 'sort') {
        data.sort = Number.isFinite(Number(body.sort)) ? Number(body.sort) : 0;
        return;
      }
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = LIMITS[f] ? v.slice(0, LIMITS[f]) : v;
    }
  });
  return data;
}

async function create(req, res) {
  const data = pick(req.body);
  if (!data.title) return fail(res, '标题为必填项');

  const r = await execute(
    `INSERT INTO \`electric_doc\` (${FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${FIELDS.map(() => '?').join(', ')})`,
    FIELDS.map((f) => data[f] !== undefined ? data[f] : (f === 'sort' ? 0 : ''))
  );
  return ok(res, { id: r.insertId }, '资料已添加');
}

async function update(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const data = pick(req.body);
  const keys = Object.keys(data);
  if (!keys.length) return fail(res, '没有需要修改的内容');

  const r = await execute(
    `UPDATE \`electric_doc\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE ` + '`id` = ?',
    [...keys.map((k) => data[k]), id]
  );
  if (!r.affectedRows) return fail(res, '资料不存在', 404);
  return ok(res, { id }, '已保存');
}

async function detail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const row = await queryOne('SELECT * FROM `electric_doc` WHERE `id` = ?', [id]);
  if (!row) return fail(res, '资料不存在', 404);
  return ok(res, row);
}

async function remove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const r = await execute('DELETE FROM `electric_doc` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '资料不存在', 404);
  await execute('DELETE FROM `user_collect` WHERE `type` = ? AND `target_id` = ?', ['doc', id]);
  return ok(res, null, '已删除，相关收藏已清理');
}

module.exports = { list, detail, create, update, remove };
