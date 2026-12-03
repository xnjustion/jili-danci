/**
 * 统一返回格式：{ code, msg, data }
 * code = 0 表示成功；非 0 表示业务失败（前端拦截器只看 code 即可）
 */
function ok(res, data = null, msg = 'ok') {
  return res.json({ code: 0, msg, data });
}

function fail(res, msg = '操作失败', code = 1, httpStatus = 200) {
  return res.status(httpStatus).json({ code, msg, data: null });
}

/**
 * 包裹 async 控制器，异常自动进入全局错误处理，避免每个接口都写 try/catch
 */
function wrap(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { ok, fail, wrap };
