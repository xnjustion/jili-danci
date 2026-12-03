/**
 * 电工工具箱接口（小程序端）
 * - categories：首页分类网格，只返回上架分类，附带每个分类下的条目数
 * - items：某个分类下的条目列表（分页）
 * - detail：条目详情
 * 分类上的 link 非空时，前端直接跳该页面，不再请求列表
 */
const { query, queryOne } = require('../config/db');
const { ok, fail } = require('../utils/response');
const { parsePaging, listResult } = require('../utils/paging');

/**
 * 分类列表
 * 用一条 LEFT JOIN 聚合把每个分类的条目数带上，避免前端 N+1 查询
 */
async function categories(req, res) {
  const rows = await query(
    'SELECT c.`id`, c.`name`, c.`sub`, c.`icon`, c.`icon_img`, c.`color`, c.`link`, c.`zone`, c.`sort`, ' +
      'COUNT(i.`id`) AS `item_count` ' +
      'FROM `electric_category` c ' +
      'LEFT JOIN `electric_item` i ON i.`category_id` = c.`id` AND i.`status` = 1 ' +
      'WHERE c.`status` = 1 ' +
      'GROUP BY c.`id` ' +
      'ORDER BY c.`sort` DESC, c.`id` ASC'
  );
  return ok(res, rows);
}

/**
 * 分类下的条目列表
 * category_id 必填，避免一次把所有条目拉出来
 */
async function items(req, res) {
  const categoryId = Number(req.query.category_id || req.query.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) return fail(res, 'category_id 不合法');

  const { page, pageSize, offset } = parsePaging(req.query);
  const keyword = String(req.query.keyword || '').trim();

  const where = ['`category_id` = ?', '`status` = 1'];
  const params = [categoryId];
  if (keyword) {
    where.push('`title` LIKE ?');
    params.push(`%${keyword}%`);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`electric_item\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT `id`, `title`, `summary`, `badge`, `sort`, `create_time` FROM `electric_item` ' +
      `${whereSql} ORDER BY ` + '`sort` DESC, `id` ASC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

/**
 * 条目详情：顺带把所属分类名称返回，前端标题栏直接用
 */
async function detail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const row = await queryOne(
    'SELECT i.*, c.`name` AS `category_name` FROM `electric_item` i ' +
      'LEFT JOIN `electric_category` c ON c.`id` = i.`category_id` ' +
      'WHERE i.`id` = ? AND i.`status` = 1',
    [id]
  );
  if (!row) return fail(res, '内容不存在或已下架', 404);

  return ok(res, row);
}

module.exports = { categories, items, detail };
