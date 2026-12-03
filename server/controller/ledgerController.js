/**
 * 维保工单台账：增删改查 + 导出 CSV
 * 所有操作都按 openid 隔离，用户只能看到/修改自己的工单
 */
const fs = require('fs/promises');
const path = require('path');
const config = require('../config');
const { query, queryOne, execute } = require('../config/db');
const { ok, fail } = require('../utils/response');
const { parsePaging, listResult } = require('../utils/paging');
const { buildCsv } = require('../utils/csv');
const { md5 } = require('../utils/token');

const FIELDS = ['project_name', 'address', 'device_name', 'fault_desc', 'solve_method', 'replace_part'];
const LIMITS = { project_name: 150, address: 200, device_name: 150, replace_part: 255 };

function pick(body) {
  const data = {};
  FIELDS.forEach((f) => {
    if (body[f] !== undefined) {
      const v = String(body[f] === null ? '' : body[f]).trim();
      data[f] = LIMITS[f] ? v.slice(0, LIMITS[f]) : v.slice(0, 5000);
    }
  });
  return data;
}

async function create(req, res) {
  const data = pick(req.body);
  if (!data.project_name) return fail(res, '请填写项目名称');

  const values = [];
  const columns = ['`openid`'];
  values.push(req.openid);
  FIELDS.forEach((f) => {
    if (data[f] !== undefined) {
      columns.push(`\`${f}\``);
      values.push(data[f]);
    }
  });

  const r = await execute(
    `INSERT INTO \`user_ledger\` (${columns.join(', ')}) VALUES (${values.map(() => '?').join(', ')})`,
    values
  );

  return ok(res, { id: r.insertId }, '已保存');
}

async function update(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const data = pick(req.body);
  const keys = Object.keys(data);
  if (!keys.length) return fail(res, '没有需要修改的内容');

  const r = await execute(
    `UPDATE \`user_ledger\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} ` +
      'WHERE `id` = ? AND `openid` = ?',
    [...keys.map((k) => data[k]), id, req.openid]
  );
  if (!r.affectedRows) return fail(res, '工单不存在或无权修改', 404);
  return ok(res, { id }, '已更新');
}

async function remove(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');

  const r = await execute(
    'DELETE FROM `user_ledger` WHERE `id` = ? AND `openid` = ?',
    [id, req.openid]
  );
  if (!r.affectedRows) return fail(res, '工单不存在或无权删除', 404);
  return ok(res, null, '已删除');
}

async function list(req, res) {
  const { page, pageSize, offset } = parsePaging(req.query);
  const keyword = String(req.query.keyword || '').trim();

  const where = ['`openid` = ?'];
  const params = [req.openid];
  if (keyword) {
    where.push('(`project_name` LIKE ? OR `device_name` LIKE ? OR `fault_desc` LIKE ? OR `address` LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM \`user_ledger\` ${whereSql}`,
    params
  );
  const rows = await query(
    'SELECT * FROM `user_ledger` ' +
      `${whereSql} ORDER BY ` + '`id` DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset]
  );

  return ok(res, listResult(rows, countRow.total, page, pageSize));
}

async function detail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return fail(res, '参数不合法');
  const row = await queryOne(
    'SELECT * FROM `user_ledger` WHERE `id` = ? AND `openid` = ?',
    [id, req.openid]
  );
  if (!row) return fail(res, '工单不存在', 404);
  return ok(res, row);
}

/** 导出我的全部工单为 CSV，返回可直接下载的绝对地址 */
async function exportCsv(req, res) {
  const rows = await query(
    'SELECT `project_name`, `address`, `device_name`, `fault_desc`, `solve_method`, `replace_part`, `create_time` ' +
      'FROM `user_ledger` WHERE `openid` = ? ORDER BY `id` DESC',
    [req.openid]
  );
  if (!rows.length) return fail(res, '台账里还没有记录，先去新增一条吧');

  const header = ['项目名称', '地址', '设备名', '故障现象', '处理方案', '更换配件', '创建时间'];
  const body = rows.map((r) => [
    r.project_name,
    r.address,
    r.device_name,
    r.fault_desc,
    r.solve_method,
    r.replace_part,
    r.create_time
  ]);

  const dir = path.join(config.publicDir, 'exports');
  await fs.mkdir(dir, { recursive: true });
  const fileName = `ledger_${md5(req.openid).slice(0, 8)}_${Date.now()}.csv`;
  const filePath = path.join(dir, fileName);
  await fs.writeFile(filePath, buildCsv([header, ...body]), 'utf8');

  const base = config.publicBaseUrl || `${req.protocol}://${req.get('host')}`;
  return ok(res, {
    url: `${base}/static/exports/${fileName}`,
    count: rows.length,
    fileName
  });
}

module.exports = { create, update, remove, list, detail, exportCsv };
