/**
 * 工控资料接口（小程序端，免登录可读）
 * 链路：分类网格（图1）→ 分类下文档/文件夹列表（图2）→ 文档详情
 */
const { query, queryOne } = require('../config/db');
const { ok, fail } = require('../utils/response');

/** 分类列表：带各自文档数量，供工控页「工控资料」网格渲染 */
async function categories(req, res) {
  const rows = await query(
    'SELECT c.`id`, c.`name`, c.`icon`, c.`color`, c.`sort`, ' +
      '(SELECT COUNT(*) FROM `material_doc` d WHERE d.`category_id` = c.`id` AND d.`status` = 1) AS `doc_count` ' +
      'FROM `material_category` c ' +
      'WHERE c.`status` = 1 ' +
      'ORDER BY c.`sort` DESC, c.`id` ASC'
  );
  return ok(res, rows);
}

/**
 * 分类下的文档列表
 * - keyword：按标题/分组名模糊搜索（搜索时把同分组的文档展开平铺）
 * - 未搜索：按 folder → doc 分组返回，前端先渲染文件夹再渲染文档
 */
async function list(req, res) {
  const categoryId = Number(req.query.category_id || req.query.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) return fail(res, 'category_id 不合法');

  const cate = await queryOne(
    'SELECT `id`, `name` FROM `material_category` WHERE `id` = ? AND `status` = 1',
    [categoryId]
  );
  if (!cate) return fail(res, '分类不存在或已下架', 404);

  const keyword = String(req.query.keyword || '').trim();
  const where = ['d.`category_id` = ?', 'd.`status` = 1'];
  const params = [categoryId];
  if (keyword) {
    where.push('(d.`title` LIKE ? OR d.`group_name` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const rows = await query(
    'SELECT d.`id`, d.`group_name`, d.`title`, d.`doc_type`, d.`summary`, d.`file_url`, d.`sort` ' +
      `FROM \`material_doc\` d ${whereSql} ` +
      'ORDER BY d.`doc_type` ASC, d.`sort` DESC, d.`id` ASC',
    params
  );

  // 未搜索：按分组归组，文件夹分组在前；搜索：平铺返回
  if (!keyword) {
    const groups = [];
    const groupMap = new Map();
    const looseDocs = [];
    rows.forEach((d) => {
      if (d.doc_type === 'folder') {
        groups.push({ id: d.id, name: d.group_name, doc_type: 'folder' });
      } else if (d.group_name) {
        if (!groupMap.has(d.group_name)) groupMap.set(d.group_name, []);
        groupMap.get(d.group_name).push(d);
      } else {
        looseDocs.push(d);
      }
    });
    // 把挂到已有文件夹分组下的文档，合并进对应分组
    const folderGroups = groups.map((g) => ({
      ...g,
      docs: groupMap.get(g.name) || []
    }));
    return ok(res, { category: cate, groups: folderGroups, looseDocs });
  }

  return ok(res, { category: cate, groups: [], looseDocs: rows });
}

/** 文档详情：正文、外链、是否已收藏 */
async function detail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const row = await queryOne('SELECT * FROM `material_doc` WHERE `id` = ? AND `status` = 1', [id]);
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
