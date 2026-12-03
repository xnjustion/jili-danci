/**
 * 厂家品牌资料后台管理
 * 两类数据：
 * 1. 品牌（brand）—— 工控页顶部品牌卡片
 * 2. 型号资料（brand_model）—— 品牌 × 品类 × 型号 → 说明书
 * 删除品牌时连带清理其下型号，避免出现悬空型号
 */
const { query, queryOne, execute } = require('../../config/db');
const { ok, fail } = require('../../utils/response');
const { parsePaging, listResult } = require('../../utils/paging');

// ------------------------------------------------------------
// 品牌
// ------------------------------------------------------------
async function brandList(req, res) {
  const rows = await query(
    'SELECT b.`id`, b.`name_cn`, b.`name_en`, b.`logo_text`, b.`color`, b.`intro`, b.`sort`, b.`status`, ' +
      'COUNT(m.`id`) AS `model_count` ' +
      'FROM `brand` b LEFT JOIN `brand_model` m ON m.`brand_id` = b.`id` ' +
      'GROUP BY b.`id` ORDER BY b.`sort` DESC, b.`id` ASC'
  );
  return ok(res, rows);
}

const BRAND_FIELDS = ['name_cn', 'name_en', 'logo_text', 'color', 'intro', 'sort', 'status'];
const BRAND_LIMITS = { name_cn: 50, name_en: 80, logo_text: 30, color: 20, intro: 200 };

function pickBrand(body) {
  const data = {};
  BRAND_FIELDS.forEach((f) => {
    if (body[f] === undefined) return;
    if (f === 'sort') {
      data[f] = Number.isFinite(Number(body[f])) ? Number(body[f]) : 0;
    } else if (f === 'status') {
      data.status = Number(body.status) === 0 ? 0 : 1;
    } else {
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = BRAND_LIMITS[f] ? v.slice(0, BRAND_LIMITS[f]) : v;
    }
  });
  return data;
}

async function brandSave(req, res) {
  const data = pickBrand(req.body);
  if (!data.name_cn) return fail(res, '厂家中文名称不能为空');

  const id = Number(req.params.id || req.body.id);
  if (Number.isInteger(id) && id > 0) {
    const keys = Object.keys(data);
    if (!keys.length) return fail(res, '没有需要修改的内容');
    const r = await execute(
      `UPDATE \`brand\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE \`id\` = ?`,
      [...keys.map((k) => data[k]), id]
    );
    if (!r.affectedRows) return fail(res, '品牌不存在', 404);
    return ok(res, { id }, '品牌已保存');
  }

  const r = await execute(
    `INSERT INTO \`brand\` (${BRAND_FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${BRAND_FIELDS.map(() => '?').join(', ')})`,
    BRAND_FIELDS.map((f) => {
      if (data[f] !== undefined) return data[f];
      if (f === 'sort') return 0;
      if (f === 'status') return 1;
      if (f === 'color') return '#2F7FE3';
      return '';
    })
  );
  return ok(res, { id: r.insertId }, '品牌已添加');
}

async function brandRemove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const countRow = await queryOne('SELECT COUNT(*) AS total FROM `brand_model` WHERE `brand_id` = ?', [id]);
  const r = await execute('DELETE FROM `brand` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '品牌不存在', 404);

  await execute('DELETE FROM `brand_model` WHERE `brand_id` = ?', [id]);
  return ok(res, null, `已删除，同时清理了该品牌下 ${countRow.total} 条型号资料`);
}

// ------------------------------------------------------------
// 型号资料
// ------------------------------------------------------------
async function modelList(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const brandId = Number(req.query.brand_id);
  const category = String(req.query.category || '').trim();
  const keyword = String(req.query.keyword || '').trim();

  const where = [];
  const params = [];
  if (Number.isInteger(brandId) && brandId > 0) {
    where.push('m.`brand_id` = ?');
    params.push(brandId);
  }
  if (category) {
    where.push('m.`category` = ?');
    params.push(category);
  }
  if (keyword) {
    where.push('(m.`model` LIKE ? OR m.`series` LIKE ? OR m.`manual_title` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM \`brand_model\` m ${whereSql}`, params);
  const rows = await query(
    'SELECT m.*, b.`name_cn` AS `brand_name` FROM `brand_model` m ' +
      'LEFT JOIN `brand` b ON b.`id` = m.`brand_id` ' +
      `${whereSql} ORDER BY m.` + '`sort` DESC, m.`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function modelDetail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const row = await queryOne('SELECT * FROM `brand_model` WHERE `id` = ?', [id]);
  if (!row) return fail(res, '资料不存在', 404);
  return ok(res, row);
}

const MODEL_FIELDS = ['brand_id', 'category', 'model', 'series', 'summary', 'manual_title', 'manual_url', 'content', 'sort', 'status'];
const MODEL_LIMITS = { category: 20, model: 80, series: 80, summary: 300, manual_title: 150, manual_url: 255, content: 200000 };

function pickModel(body) {
  const data = {};
  MODEL_FIELDS.forEach((f) => {
    if (body[f] === undefined) return;
    if (f === 'sort' || f === 'brand_id') {
      data[f] = Number.isFinite(Number(body[f])) ? Number(body[f]) : 0;
    } else if (f === 'status') {
      data.status = Number(body.status) === 0 ? 0 : 1;
    } else {
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = MODEL_LIMITS[f] ? v.slice(0, MODEL_LIMITS[f]) : v;
    }
  });
  return data;
}

async function modelSave(req, res) {
  const data = pickModel(req.body);
  const id = Number(req.params.id || req.body.id);

  if (Number.isInteger(id) && id > 0) {
    const keys = Object.keys(data);
    if (!keys.length) return fail(res, '没有需要修改的内容');
    const r = await execute(
      `UPDATE \`brand_model\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE \`id\` = ?`,
      [...keys.map((k) => data[k]), id]
    );
    if (!r.affectedRows) return fail(res, '资料不存在', 404);
    return ok(res, { id }, '资料已保存');
  }

  if (!data.model) return fail(res, '型号不能为空');
  if (!data.brand_id) return fail(res, '请选择所属品牌');
  if (!data.category) return fail(res, '请选择品类（变频器 / PLC）');
  const r = await execute(
    `INSERT INTO \`brand_model\` (${MODEL_FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${MODEL_FIELDS.map(() => '?').join(', ')})`,
    MODEL_FIELDS.map((f) => {
      if (data[f] !== undefined) return data[f];
      if (f === 'sort') return 0;
      if (f === 'status') return 1;
      if (f === 'brand_id') return 0;
      return '';
    })
  );
  return ok(res, { id: r.insertId }, '型号资料已添加');
}

async function modelRemove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const r = await execute('DELETE FROM `brand_model` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '资料不存在', 404);
  return ok(res, null, '已删除');
}

module.exports = {
  brandList,
  brandSave,
  brandRemove,
  modelList,
  modelDetail,
  modelSave,
  modelRemove
};
