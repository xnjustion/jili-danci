/**
 * 后台业务数据：仪表盘统计、反馈/工单/计算记录的全量查看
 */
const { query, queryOne, execute } = require('../../config/db');
const { ok, fail } = require('../../utils/response');
const { parsePaging, listResult } = require('../../utils/paging');

const TABLES = [
  ['fault_code', '故障码'],
  ['electric_doc', '电工资料'],
  ['calc_history', '计算记录'],
  ['user_collect', '用户收藏'],
  ['user_ledger', '维保工单'],
  ['feedback', '用户反馈'],
  ['admin_user', '管理员']
];

async function stats(req, res) {
  const result = [];
  for (const [table, label] of TABLES) {
    const row = await queryOne(`SELECT COUNT(*) AS total FROM \`${table}\``);
    result.push({ table, label, total: row.total });
  }
  // 最近 7 天新增工单
  const week = await query(
    'SELECT DATE(`create_time`) AS day, COUNT(*) AS total FROM `user_ledger` ' +
      'WHERE `create_time` >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(`create_time`) ORDER BY day'
  );
  return ok(res, { tables: result, weekLedger: week });
}

async function feedbackList(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const countRow = await queryOne('SELECT COUNT(*) AS total FROM `feedback`');
  const rows = await query(
    'SELECT `id`, `openid`, `content`, `create_time` FROM `feedback` ORDER BY `id` DESC LIMIT ? OFFSET ?',
    [pageSize, offset]
  );
  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function feedbackRemove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const r = await execute('DELETE FROM `feedback` WHERE `id` = ?', [id]);
  if (!r.affectedRows) return fail(res, '反馈不存在', 404);
  return ok(res, null, '已删除');
}

async function ledgerList(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const keyword = String(req.query.keyword || '').trim();
  const where = [];
  const params = [];
  if (keyword) {
    where.push('(`project_name` LIKE ? OR `device_name` LIKE ? OR `openid` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM \`user_ledger\` ${whereSql}`, params);
  const rows = await query(
    'SELECT * FROM `user_ledger` ' + `${whereSql} ORDER BY ` + '`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );
  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function calcList(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const countRow = await queryOne('SELECT COUNT(*) AS total FROM `calc_history`');
  const rows = await query(
    'SELECT `id`, `openid`, `type`, `content`, `result`, `create_time` FROM `calc_history` ' +
      'ORDER BY `id` DESC LIMIT ? OFFSET ?',
    [pageSize, offset]
  );
  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

module.exports = {
  stats,
  feedbackList,
  feedbackRemove,
  ledgerList,
  calcList
};
