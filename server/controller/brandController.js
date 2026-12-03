/**
 * 厂家品牌资料接口（小程序端，免登录可读）
 * 链路：品牌列表 → 品牌下品类（变频器/PLC）→ 品类下型号 → 型号说明书详情
 */
const { query, queryOne } = require('../config/db');
const { ok, fail } = require('../utils/response');

/** 固定品类顺序，前端 Tab 直接复用 */
const CATEGORIES = ['变频器', 'PLC'];

/**
 * 品牌列表
 * 每个品牌带上变频器 / PLC 各自的型号数量，前端卡片可显示品类数
 */
async function brands(req, res) {
  const rows = await query(
    'SELECT b.`id`, b.`name_cn`, b.`name_en`, b.`logo_text`, b.`color`, b.`intro`, b.`sort`, ' +
      'SUM(CASE WHEN m.`category` = ? THEN 1 ELSE 0 END) AS `vfd_count`, ' +
      'SUM(CASE WHEN m.`category` = ? THEN 1 ELSE 0 END) AS `plc_count` ' +
      'FROM `brand` b ' +
      'LEFT JOIN `brand_model` m ON m.`brand_id` = b.`id` AND m.`status` = 1 ' +
      'WHERE b.`status` = 1 ' +
      'GROUP BY b.`id` ' +
      'ORDER BY b.`sort` DESC, b.`id` ASC',
    ['变频器', 'PLC']
  );
  return ok(res, rows);
}

/**
 * 某个品牌下有资料的品类（变频器 / PLC），带各自型号数量
 * 用于点进品牌后先选品类，空品类不显示
 */
async function categories(req, res) {
  const brandId = Number(req.query.brand_id || req.query.brandId);
  if (!Number.isInteger(brandId) || brandId <= 0) return fail(res, 'brand_id 不合法');

  const brand = await queryOne(
    'SELECT `id`, `name_cn`, `name_en` FROM `brand` WHERE `id` = ? AND `status` = 1',
    [brandId]
  );
  if (!brand) return fail(res, '品牌不存在或已下架', 404);

  const rows = await query(
    'SELECT `category`, COUNT(*) AS `count` FROM `brand_model` ' +
      'WHERE `brand_id` = ? AND `status` = 1 GROUP BY `category`',
    [brandId]
  );

  const map = rows.reduce((acc, r) => {
    acc[r.category] = Number(r.count) || 0;
    return acc;
  }, {});

  const list = CATEGORIES.map((c) => ({
    category: c,
    count: map[c] || 0
  })).filter((c) => c.count > 0);

  return ok(res, { brand, categories: list });
}

/**
 * 某品牌某品类下的型号列表
 */
async function models(req, res) {
  const brandId = Number(req.query.brand_id || req.query.brandId);
  const category = String(req.query.category || '').trim();
  if (!Number.isInteger(brandId) || brandId <= 0) return fail(res, 'brand_id 不合法');
  if (!category) return fail(res, '品类不合法');

  const brand = await queryOne(
    'SELECT `id`, `name_cn`, `name_en` FROM `brand` WHERE `id` = ? AND `status` = 1',
    [brandId]
  );
  if (!brand) return fail(res, '品牌不存在或已下架', 404);

  const keyword = String(req.query.keyword || '').trim();
  const where = ['m.`brand_id` = ?', 'm.`category` = ?', 'm.`status` = 1'];
  const params = [brandId, category];
  if (keyword) {
    where.push('(m.`model` LIKE ? OR m.`series` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }

  const rows = await query(
    'SELECT m.`id`, m.`model`, m.`series`, m.`summary`, m.`manual_title`, m.`sort` ' +
      'FROM `brand_model` m ' +
      `WHERE ${where.join(' AND ')} ` +
      'ORDER BY m.`sort` DESC, m.`id` ASC',
    params
  );

  return ok(res, { brand, category, list: rows });
}

/**
 * 型号说明书详情
 */
async function detail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const row = await queryOne(
    'SELECT m.*, b.`name_cn` AS `brand_cn`, b.`name_en` AS `brand_en`, b.`color` AS `brand_color` ' +
      'FROM `brand_model` m ' +
      'LEFT JOIN `brand` b ON b.`id` = m.`brand_id` ' +
      'WHERE m.`id` = ? AND m.`status` = 1',
    [id]
  );
  if (!row) return fail(res, '资料不存在或已下架', 404);

  return ok(res, row);
}

module.exports = { brands, categories, models, detail };
