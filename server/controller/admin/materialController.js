/**
 * 工控资料后台管理
 * 两类数据：
 * 1. 分类（material_category）—— 工控页「工控资料」网格上的图标分类
 * 2. 文档（material_doc）—— 分类下的文件夹分组 / 文档项
 * 删除分类时连带删除该分类下所有文档。
 */
const { query, queryOne, execute } = require('../../config/db');
const { ok, fail } = require('../../utils/response');
const { parsePaging, listResult } = require('../../utils/paging');

// ------------------------------------------------------------
// 分类
// ------------------------------------------------------------
async function categoryList(req, res) {
  const rows = await query(
    'SELECT c.`id`, c.`name`, c.`icon`, c.`color`, c.`sort`, c.`status`, c.`create_time`, ' +
      '(SELECT COUNT(*) FROM `material_doc` d WHERE d.`category_id` = c.`id`) AS `doc_count` ' +
      'FROM `material_category` c ' +
      'ORDER BY c.`sort` DESC, c.`id` ASC'
  );
  return ok(res, rows);
}

const CAT_FIELDS = ['name', 'icon', 'color', 'sort', 'status'];
const CAT_LIMITS = { name: 50, icon: 10, color: 20 };

function pickCategory(body) {
  const data = {};
  CAT_FIELDS.forEach((f) => {
    if (body[f] === undefined) return;
    if (f === 'sort') {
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
  const id = Number(req.params.id || req.body.id);

  if (Number.isInteger(id) && id > 0) {
    const keys = Object.keys(data);
    if (!keys.length) return fail(res, '没有需要修改的内容');
    const r = await execute(
      `UPDATE \`material_category\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE \`id\` = ?`,
      [...keys.map((k) => data[k]), id]
    );
    if (!r.affectedRows) return fail(res, '分类不存在', 404);
    return ok(res, { id }, '分类已保存');
  }

  if (!data.name) return fail(res, '分类名称不能为空');

  const r = await execute(
    `INSERT INTO \`material_category\` (${CAT_FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${CAT_FIELDS.map(() => '?').join(', ')})`,
    CAT_FIELDS.map((f) => {
      if (data[f] !== undefined) return data[f];
      if (f === 'sort') return 0;
      if (f === 'status') return 1;
      if (f === 'icon') return '资';
      if (f === 'color') return '#2F7FE3';
      return '';
    })
  );
  return ok(res, { id: r.insertId }, '分类已添加');
}

async function categoryRemove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const countRow = await queryOne('SELECT COUNT(*) AS total FROM `material_doc` WHERE `category_id` = ?', [id]);
  const r = await execute('DELETE FROM `material_category` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '分类不存在', 404);

  await execute('DELETE FROM `material_doc` WHERE `category_id` = ?', [id]);
  return ok(res, null, `已删除，同时清理了该分类下 ${countRow.total} 条内容`);
}

// ------------------------------------------------------------
// 文档 / 文件夹
// ------------------------------------------------------------
async function docList(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const categoryId = Number(req.query.category_id);
  const keyword = String(req.query.keyword || '').trim();

  const where = [];
  const params = [];
  if (Number.isInteger(categoryId) && categoryId > 0) {
    where.push('d.`category_id` = ?');
    params.push(categoryId);
  }
  if (keyword) {
    where.push('(d.`title` LIKE ? OR d.`group_name` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM \`material_doc\` d ${whereSql}`, params);
  const rows = await query(
    'SELECT d.`id`, d.`category_id`, d.`group_name`, d.`title`, d.`doc_type`, d.`file_url`, ' +
      'd.`summary`, d.`sort`, d.`status`, d.`create_time`, c.`name` AS `category_name` ' +
      'FROM `material_doc` d LEFT JOIN `material_category` c ON c.`id` = d.`category_id` ' +
      whereSql + ' ORDER BY d.`doc_type` ASC, d.`sort` DESC, d.`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function docDetail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const row = await queryOne('SELECT * FROM `material_doc` WHERE `id` = ?', [id]);
  if (!row) return fail(res, '内容不存在', 404);
  return ok(res, row);
}

const DOC_FIELDS = ['category_id', 'group_name', 'title', 'doc_type', 'file_url', 'summary', 'content', 'sort', 'status'];
const DOC_LIMITS = { group_name: 80, title: 150, file_url: 255, summary: 300, content: 200000 };

function pickDoc(body) {
  const data = {};
  DOC_FIELDS.forEach((f) => {
    if (body[f] === undefined) return;
    if (f === 'sort' || f === 'category_id') {
      data[f] = Number.isFinite(Number(body[f])) ? Number(body[f]) : 0;
    } else if (f === 'status') {
      data.status = Number(body.status) === 0 ? 0 : 1;
    } else if (f === 'doc_type') {
      data.doc_type = body[f] === 'folder' ? 'folder' : 'doc';
    } else {
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = DOC_LIMITS[f] ? v.slice(0, DOC_LIMITS[f]) : v;
    }
  });
  return data;
}

async function docSave(req, res) {
  const data = pickDoc(req.body);
  const id = Number(req.params.id || req.body.id);

  if (Number.isInteger(id) && id > 0) {
    const keys = Object.keys(data);
    if (!keys.length) return fail(res, '没有需要修改的内容');
    const r = await execute(
      `UPDATE \`material_doc\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE \`id\` = ?`,
      [...keys.map((k) => data[k]), id]
    );
    if (!r.affectedRows) return fail(res, '内容不存在', 404);
    return ok(res, { id }, '内容已保存');
  }

  if (!data.category_id) return fail(res, '请选择所属分类');
  if (data.doc_type === 'folder') {
    if (!data.group_name) return fail(res, '文件夹名称不能为空');
  } else if (!data.title) {
    return fail(res, '文档标题不能为空');
  }

  const r = await execute(
    `INSERT INTO \`material_doc\` (${DOC_FIELDS.map((f) => `\`${f}\``).join(', ')}) ` +
      `VALUES (${DOC_FIELDS.map(() => '?').join(', ')})`,
    DOC_FIELDS.map((f) => {
      if (data[f] !== undefined) return data[f];
      if (f === 'sort') return 0;
      if (f === 'status') return 1;
      if (f === 'category_id') return 0;
      if (f === 'doc_type') return 'doc';
      return '';
    })
  );
  return ok(res, { id: r.insertId }, '内容已添加');
}

async function docRemove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const r = await execute('DELETE FROM `material_doc` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '内容不存在', 404);
  return ok(res, null, '已删除');
}

module.exports = {
  categoryList,
  categorySave,
  categoryRemove,
  docList,
  docDetail,
  docSave,
  docRemove
};
