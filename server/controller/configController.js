/**
 * 系统配置：公告、首页文案、联系方式、免责声明
 */
const { query } = require('../config/db');
const { ok } = require('../utils/response');

/** 一次性返回所有配置，前端启动拉一次即可 */
async function getAll(req, res) {
  const rows = await query('SELECT `config_key`, `config_value` FROM `system_config`');
  const map = {};
  rows.forEach((r) => {
    map[r.config_key] = r.config_value;
  });
  return ok(res, map);
}

/** 单个配置项，缺失返回空字符串而不是报错 */
async function getOne(req, res) {
  const key = String(req.params.key || '');
  const rows = await query(
    'SELECT `config_value` FROM `system_config` WHERE `config_key` = ? LIMIT 1',
    [key]
  );
  return ok(res, { key, value: rows.length ? rows[0].config_value : '' });
}

module.exports = { getAll, getOne };
