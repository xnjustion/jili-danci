/**
 * 全局错误处理 + 404
 * 把 MySQL 常见错误翻译成人话，方便联调时一眼看出问题
 */
const { fail } = require('../utils/response');

function notFound(req, res) {
  return fail(res, `接口不存在：${req.method} ${req.path}`, 404, 404);
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(`[error] ${req.method} ${req.path}`, err.message);

  const map = {
    ER_NO_SUCH_TABLE: '数据表不存在，请先执行 server/sql/init.sql 初始化数据库',
    ER_BAD_DB_ERROR: '数据库不存在，请先执行 server/sql/init.sql',
    ECONNREFUSED: '连不上 MySQL，请检查数据库服务是否启动',
    ER_ACCESS_DENIED_ERROR: '数据库账号或密码错误，请检查 .env 配置',
    ER_DUP_ENTRY: '数据已存在，请勿重复提交'
  };

  const msg = map[err.code] || (req.app.get('env') === 'production' ? '服务器内部错误' : (err.message || '服务器内部错误'));
  return fail(res, msg, 500, 500);
}

module.exports = { notFound, errorHandler };
