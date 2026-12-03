/**
 * 故障码后台管理：分页列表、新增、修改、删除
 * 删除时同步清理用户收藏，避免出现指向已删除内容的悬空收藏
 */
const { query, queryOne, execute } = require('../../config/db');
const { ok, fail } = require('../../utils/response');
const { parsePaging, listResult } = require('../../utils/paging');

const FIELDS = ['brand', 'type', 'code', 'title', 'desc', 'solve'];
const LIMITS = { brand: 50, type: 20, code: 50, title: 120, desc: 5000, solve: 5000 };

async function list(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const keyword = String(req.query.keyword || '').trim();
  const brand = String(req.query.brand || '').trim();
  const type = String(req.query.type || '').trim();

  const where = [];
  const params = [];
  if (keyword) {
    where.push('(`code` LIKE ? OR `title` LIKE ? OR `desc` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  if (brand) {
    where.push('`brand` = ?');
    params.push(brand);
  }
  if (type) {
    where.push('`type` = ?');
    params.push(type);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`fault_code\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT * FROM `fault_code` ' +
      `${whereSql} ORDER BY ` + '`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

function pick(body) {
  const data = {};
  FIELDS.forEach((f) => {
    if (body[f] !== undefined) {
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = LIMITS[f] ? v.slice(0, LIMITS[f]) : v;
    }
  });
  return data;
}

async function create(req, res) {
  const data = pick(req.body);
  if (!data.code || !data.title) return fail(res, '故障码和故障名称为必填项');

  const r = await execute(
    `INSERT INTO \`fault_code\` (${FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${FIELDS.map(() => '?').join(', ')})`,
    FIELDS.map((f) => data[f] || '')
  );
  return ok(res, { id: r.insertId }, '故障码已添加');
}

async function update(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const data = pick(req.body);
  const keys = Object.keys(data);
  if (!keys.length) return fail(res, '没有需要修改的内容');

  const r = await execute(
    `UPDATE \`fault_code\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE ` + '`id` = ?',
    [...keys.map((k) => data[k]), id]
  );
  if (!r.affectedRows) return fail(res, '故障码不存在', 404);
  return ok(res, { id }, '已保存');
}

async function remove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const r = await execute('DELETE FROM `fault_code` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '故障码不存在', 404);
  await execute('DELETE FROM `user_collect` WHERE `type` = ? AND `target_id` = ?', ['fault', id]);
  return ok(res, null, '已删除，相关收藏已清理');
}

module.exports = { list, create, update, remove };
