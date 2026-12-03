/**
 * 系统配置后台管理：列表 + 保存（upsert）
 * 小程序端只读，这里可以改公告、首页文案、联系方式、免责声明
 */
const { query, execute } = require('../../config/db');
const { ok, fail } = require('../../utils/response');

async function list(req, res) {
  const rows = await query(
    'SELECT `id`, `config_key`, `config_value`, `remark` FROM `system_config` ORDER BY `id`'
  );
  return ok(res, rows);
}

async function save(req, res) {
  const key = String(req.body.key || '').trim();
  const value = String(req.body.value === null || req.body.value === undefined ? '' : req.body.value);
  const remark = String(req.body.remark || '').slice(0, 100);
  if (!key) return fail(res, '配置键不能为空');

  await execute(
    'INSERT INTO `system_config` (`config_key`, `config_value`, `remark`) VALUES (?, ?, ?) ' +
      'ON DUPLICATE KEY UPDATE `config_value` = VALUES(`config_value`), `remark` = VALUES(`remark`)',
    [key.slice(0, 50), value.slice(0, 10000), remark]
  );
  return ok(res, { key }, '配置已保存');
}

async function remove(req, res) {
  const key = String(req.body.key || req.params.key || '').trim();
  if (!key) return fail(res, '配置键不能为空');
  await execute('DELETE FROM `system_config` WHERE `config_key` = ?', [key]);
  return ok(res, null, '已删除');
}

module.exports = { list, save, remove };
