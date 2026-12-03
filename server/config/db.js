/**
 * MySQL 连接池（mysql2/promise）
 * - 连接池是懒加载的：服务启动时不会真的去连库，只有执行 SQL 时才建立连接
 * - query 走文本协议（mysql2 会做严格转义，LIMIT ? 这种占位也能正常工作）
 * - execute 用于 INSERT/UPDATE/DELETE，直接返回 ResultSetHeader（含 insertId / affectedRows）
 */
const mysql = require('mysql2/promise');
const config = require('./index');

const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  charset: config.db.charset,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+08:00',
  dateStrings: true
});

/** 查询，返回结果行数组 */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/** 查询单行，没有则返回 null */
async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows.length ? rows[0] : null;
}

/** 写操作，返回 ResultSetHeader（insertId / affectedRows） */
async function execute(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return result;
}

/** 事务封装：callback 里用传进去的 conn 执行 SQL */
async function transaction(callback) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** 启动自检：能连上库就打印版本，连不上只告警，不阻止服务启动 */
async function checkConnection() {
  try {
    const rows = await query('SELECT VERSION() AS version');
    console.log(`[db] 数据库连接成功，MySQL ${rows[0].version}`);
    return true;
  } catch (err) {
    console.warn(`[db] 数据库连接失败：${err.message}`);
    console.warn('[db] 请确认 .env 里的 DB_* 配置，或先执行 server/sql/init.sql 建库建表');
    return false;
  }
}

module.exports = { pool, query, queryOne, execute, transaction, checkConnection };
