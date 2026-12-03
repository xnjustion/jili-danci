/**
 * 电工工具箱后台管理
 * 两类数据：
 * 1. 分类（electric_category）—— 首页网格上的卡片，可改名称/副标题/图标字/颜色/跳转/排序/上下架
 * 2. 条目（electric_item）—— 分类下的图文内容
 * 删除分类时会连带删除该分类下所有条目，并明确告知影响条数
 */
const { query, queryOne, execute } = require('../../config/db');
const { ok, fail } = require('../../utils/response');
const { parsePaging, listResult } = require('../../utils/paging');

// ------------------------------------------------------------
// 分类
// ------------------------------------------------------------
async function categoryList(req, res) {
  const rows = await query(
    'SELECT c.*, COUNT(i.`id`) AS `item_count` FROM `electric_category` c ' +
      'LEFT JOIN `electric_item` i ON i.`category_id` = c.`id` ' +
      'GROUP BY c.`id` ORDER BY c.`sort` DESC, c.`id` ASC'
  );
  return ok(res, rows);
}

const CAT_FIELDS = ['name', 'sub', 'icon', 'icon_img', 'color', 'link', 'zone', 'sort', 'status'];
const CAT_LIMITS = { name: 50, sub: 100, icon: 10, icon_img: 120, color: 20, link: 120 };

function pickCategory(body) {
  const data = {};
  CAT_FIELDS.forEach((f) => {
    if (body[f] === undefined) return;
    if (f === 'sort' || f === 'zone') {
      data[f] = Number.isFinite(Number(body[f])) ? Number(body[f]) : 0;
    } else if (f === 'status') {
      data.status = Number(body.status) === 0 ? 0 : 1;
    } else {
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = CAT_LIMITS[f] ? v.slice(0, CAT_LIMITS[f]) : v;
    }
  });
  return data;
}

async function categorySave(req, res) {
  const data = pickCategory(req.body);
  if (!data.name) return fail(res, '分类名称不能为空');

  const id = Number(req.body.id);
  if (Number.isInteger(id) && id > 0) {
    const keys = Object.keys(data);
    const r = await execute(
      `UPDATE \`electric_category\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE ` + '`id` = ?',
      [...keys.map((k) => data[k]), id]
    );
    if (!r.affectedRows) return fail(res, '分类不存在', 404);
    return ok(res, { id }, '分类已保存');
  }

  const r = await execute(
    `INSERT INTO \`electric_category\` (${CAT_FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${CAT_FIELDS.map(() => '?').join(', ')})`,
    CAT_FIELDS.map((f) => {
      if (data[f] !== undefined) return data[f];
      if (f === 'sort') return 0;
      if (f === 'zone') return 0;
      if (f === 'status') return 1;
      if (f === 'icon') return '电';
      if (f === 'icon_img') return '';
      if (f === 'color') return '#2F7FE3';
      return '';
    })
  );
  return ok(res, { id: r.insertId }, '分类已添加');
}

async function categoryRemove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const countRow = await queryOne(
    'SELECT COUNT(*) AS total FROM `electric_item` WHERE `category_id` = ?',
    [id]
  );
  const r = await execute('DELETE FROM `electric_category` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '分类不存在', 404);

  await execute('DELETE FROM `electric_item` WHERE `category_id` = ?', [id]);
  return ok(res, null, `已删除，同时清理了该分类下 ${countRow.total} 条内容`);
}

// ------------------------------------------------------------
// 条目
// ------------------------------------------------------------
async function itemList(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const categoryId = Number(req.query.category_id);
  const keyword = String(req.query.keyword || '').trim();

  const where = [];
  const params = [];
  if (Number.isInteger(categoryId) && categoryId > 0) {
    where.push('i.`category_id` = ?');
    params.push(categoryId);
  }
  if (keyword) {
    where.push('i.`title` LIKE ?');
    params.push(`%${keyword}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`electric_item\` i ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT i.`id`, i.`category_id`, i.`title`, i.`summary`, i.`badge`, i.`sort`, i.`status`, i.`create_time`, ' +
      'c.`name` AS `category_name` FROM `electric_item` i ' +
      'LEFT JOIN `electric_category` c ON c.`id` = i.`category_id` ' +
      whereSql + ' ORDER BY i.`sort` DESC, i.`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function itemDetail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const row = await queryOne('SELECT * FROM `electric_item` WHERE `id` = ?', [id]);
  if (!row) return fail(res, '内容不存在', 404);
  return ok(res, row);
}

const ITEM_FIELDS = ['category_id', 'title', 'summary', 'badge', 'content', 'sort', 'status'];
const ITEM_LIMITS = { title: 150, summary: 300, badge: 8, content: 200000 };

function pickItem(body) {
  const data = {};
  ITEM_FIELDS.forEach((f) => {
    if (body[f] === undefined) return;
    if (f === 'sort' || f === 'category_id') {
      data[f] = Number.isFinite(Number(body[f])) ? Number(body[f]) : 0;
    } else if (f === 'status') {
      data.status = Number(body.status) === 0 ? 0 : 1;
    } else {
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = ITEM_LIMITS[f] ? v.slice(0, ITEM_LIMITS[f]) : v;
    }
  });
  return data;
}

async function itemSave(req, res) {
  const data = pickItem(req.body);
  const id = Number(req.body.id);

  // 编辑：允许只传改动的字段
  if (Number.isInteger(id) && id > 0) {
    const keys = Object.keys(data);
    if (!keys.length) return fail(res, '没有需要修改的内容');
    const r = await execute(
      `UPDATE \`electric_item\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE ` + '`id` = ?',
      [...keys.map((k) => data[k]), id]
    );
    if (!r.affectedRows) return fail(res, '内容不存在', 404);
    return ok(res, { id }, '内容已保存');
  }

  if (!data.title) return fail(res, '标题不能为空');
  if (!data.category_id) return fail(res, '请选择所属分类');

  const r = await execute(
    `INSERT INTO \`electric_item\` (${ITEM_FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${ITEM_FIELDS.map(() => '?').join(', ')})`,
    ITEM_FIELDS.map((f) => {
      if (data[f] !== undefined) return data[f];
      if (f === 'sort') return 0;
      if (f === 'status') return 1;
      if (f === 'category_id') return 0;
      return '';
    })
  );
  return ok(res, { id: r.insertId }, '内容已添加');
}

async function itemRemove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const r = await execute('DELETE FROM `electric_item` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '内容不存在', 404);
  return ok(res, null, '已删除');
}

module.exports = {
  categoryList,
  categorySave,
  categoryRemove,
  itemList,
  itemDetail,
  itemSave,
  itemRemove
};
