/**
 * CSV 生成工具：带 UTF-8 BOM，Excel 双击打开不乱码
 */
function cell(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** rows: 二维数组，第一行为表头 */
function buildCsv(rows) {
  const body = rows.map((r) => r.map(cell).join(',')).join('\r\n');
  return '\uFEFF' + body + '\r\n';
}

module.exports = { buildCsv };
