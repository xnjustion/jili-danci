/**
 * 分页参数解析：page 从 1 开始，pageSize 默认 10、最大 50
 */
function parsePaging(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(query.pageSize, 10) || 10));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** 统一列表返回结构 */
function listResult(rows, total, page, pageSize) {
  return { list: rows, total, page, pageSize, hasMore: page * pageSize < total };
}

module.exports = { parsePaging, listResult };
