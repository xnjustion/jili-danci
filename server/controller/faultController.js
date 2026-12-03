/**
 * 故障码接口：品牌/类型筛选、关键词搜索、分页、详情
 */
const { query, queryOne } = require('../config/db');
const { ok, fail } = require('../utils/response');
const { parsePaging, listResult } = require('../utils/paging');

/** 品牌 + 设备类型聚合，用于前端做两级筛选 */
async function brands(req, res) {
  const rows = await query(
    'SELECT `brand`, `type`, COUNT(*) AS `count` FROM `fault_code` ' +
      'GROUP BY `brand`, `type` ORDER BY `brand`, `type`'
  );
  return ok(res, rows);
}

async function list(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const brand = String(req.query.brand || '').trim();
  const type = String(req.query.type || '').trim();
  const keyword = String(req.query.keyword || '').trim();

  const where = [];
  const params = [];
  if (brand) {
    where.push('`brand` = ?');
    params.push(brand);
  }
  if (type) {
    where.push('`type` = ?');
    params.push(type);
  }
  if (keyword) {
    where.push('(`code` LIKE ? OR `title` LIKE ? OR `desc` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`fault_code\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT `id`, `brand`, `type`, `code`, `title`, `create_time` FROM `fault_code` ' +
      `${whereSql} ORDER BY \`brand\`, \`type\`, \`id\` LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function detail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const row = await queryOne('SELECT * FROM `fault_code` WHERE `id` = ?', [id]);
  if (!row) return fail(res, '故障码不存在或已下架', 404);
  return ok(res, row);
}

module.exports = { brands, list, detail };
