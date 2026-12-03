/**
 * 普通用户账号：注册 / 登录 / 当前用户 / 学习进度合并
 * 说明：
 * - 令牌复用 utils/token.js，openid 形如 u12，英语进度表 English_progress 直接按该 openid 存
 * - 密码用内置 scrypt 加盐哈希，不引入 bcrypt 等额外依赖
 */
const crypto = require('crypto');
const { execute, queryOne } = require('../config/db');
const { sign } = require('../utils/token');
const { ok, fail } = require('../utils/response');

const TABLE = 'app_user';
const USERNAME_RE = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,20}$/;

let ensurePromise = null;
function ensureTable() {
  if (!ensurePromise) {
    ensurePromise = execute(`
      CREATE TABLE IF NOT EXISTS \`${TABLE}\` (
        \`id\`          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
        \`username\`    VARCHAR(32)  NOT NULL COMMENT '用户名',
        \`password\`    VARCHAR(200) NOT NULL COMMENT 'scrypt$salt$hash',
        \`nickname\`    VARCHAR(50)  NOT NULL DEFAULT '' COMMENT '昵称',
        \`status\`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 正常 0 禁用',
        \`last_login\`  DATETIME     NULL COMMENT '最近登录时间',
        \`create_time\` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uk_username\` (\`username\`)
      ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '普通用户账号'
    `).catch((e) => {
      ensurePromise = null;
      throw e;
    });
  }
  return ensurePromise;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hash] = parts;
  const calc = crypto.scryptSync(password, salt, 64).toString('hex');
  if (calc.length !== hash.length) return false;
  return crypto.timingSafeEqual(Buffer.from(calc, 'hex'), Buffer.from(hash, 'hex'));
}

function normalizeUsername(raw) {
  return String(raw || '').trim();
}

function validate(username, password) {
  if (!USERNAME_RE.test(username)) return '用户名需为 3-20 位字母、数字、下划线或中文';
  if (String(password || '').length < 6) return '密码至少 6 位';
  if (String(password || '').length > 64) return '密码过长';
  return '';
}

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname || row.username,
    createTime: row.create_time,
    lastLogin: row.last_login
  };
}

/* ------------------------------ 注册 / 登录 ------------------------------ */

async function register(req, res) {
  await ensureTable();
  const username = normalizeUsername(req.body.username);
  const password = String(req.body.password || '');
  const nickname = String(req.body.nickname || '').trim().slice(0, 20);
  const msg = validate(username, password);
  if (msg) return fail(res, msg);

  const exists = await queryOne(`SELECT id FROM \`${TABLE}\` WHERE username = ? LIMIT 1`, [username]);
  if (exists) return fail(res, '该用户名已被注册');

  const passwordHash = hashPassword(password);
  const result = await execute(
    `INSERT INTO \`${TABLE}\` (username, password, nickname) VALUES (?, ?, ?)`,
    [username, passwordHash, nickname || username]
  );
  const id = result.insertId;
  const openid = `u${id}`;
  console.log(`[app-auth] register ok id=${id}`);

  return ok(res, {
    token: sign(openid),
    openid,
    user: { id, username, nickname: nickname || username }
  });
}

async function loginByName(req, res) {
  await ensureTable();
  const username = normalizeUsername(req.body.username);
  const password = String(req.body.password || '');
  if (!username || !password) return fail(res, '请输入用户名和密码');

  const row = await queryOne(`SELECT * FROM \`${TABLE}\` WHERE username = ? LIMIT 1`, [username]);
  if (!row || !verifyPassword(password, row.password)) {
    return fail(res, '用户名或密码不正确');
  }
  if (Number(row.status) !== 1) return fail(res, '该账号已被禁用', 403);

  await execute(`UPDATE \`${TABLE}\` SET last_login = NOW() WHERE id = ?`, [row.id]);
  const openid = `u${row.id}`;
  console.log(`[app-auth] login ok id=${row.id}`);

  return ok(res, { token: sign(openid), openid, user: publicUser(row) });
}

async function me(req, res) {
  await ensureTable();
  const openid = String(req.openid || '');
  const id = Number(openid.replace(/^u/, ''));
  if (!id) return fail(res, '登录已失效', 401);
  const row = await queryOne(`SELECT * FROM \`${TABLE}\` WHERE id = ? LIMIT 1`, [id]);
  if (!row) return fail(res, '账号不存在', 401);
  return ok(res, { user: publicUser(row), openid });
}

/* --------------------------- 学习进度合并（首次登录） --------------------------- */

function mergeValue(base, incoming) {
  if (incoming === undefined || incoming === null) return base;
  if (Array.isArray(incoming)) {
    const list = Array.isArray(base) ? base.slice() : [];
    const seen = new Set(list.map((x) => JSON.stringify(x)));
    for (const item of incoming) {
      const key = JSON.stringify(item);
      if (!seen.has(key)) {
        seen.add(key);
        list.push(item);
      }
    }
    return list;
  }
  if (typeof incoming === 'object') {
    const out = base && typeof base === 'object' && !Array.isArray(base) ? { ...base } : {};
    for (const [k, v] of Object.entries(incoming)) out[k] = mergeValue(out[k], v);
    return out;
  }
  if (typeof incoming === 'number') return Math.max(Number(base) || 0, incoming);
  if (typeof base === 'string' && base) return base;
  return incoming;
}

async function mergeProgress(req, res) {
  await ensureTable();
  const openid = String(req.openid || '');
  if (!openid) return fail(res, '登录已失效', 401);

  const body = req.body || {};
  const incoming = body.progress && typeof body.progress === 'object' ? body.progress : null;
  if (!incoming) return ok(res, { merged: false, reason: 'no-local-progress' });

  const libraryName = String(body.libraryName || '').slice(0, 50);
  const row = await queryOne('SELECT `id`, `library_name`, `progress` FROM `english_progress` WHERE `openid` = ? LIMIT 1', [openid]);
  let serverProgress = null;
  if (row && row.progress) {
    try { serverProgress = JSON.parse(row.progress); } catch (_) { serverProgress = null; }
  }

  const merged = mergeValue(serverProgress || {}, incoming);
  const text = JSON.stringify(merged);
  if (text.length > 2 * 1024 * 1024) return fail(res, '学习记录过大');

  const finalLibrary = row && row.library_name ? row.library_name : libraryName;
  if (row) {
    await execute('UPDATE `english_progress` SET `library_name` = ?, `progress` = ? WHERE `id` = ?', [finalLibrary, text, row.id]);
  } else {
    await execute('INSERT INTO `english_progress` (`openid`, `library_name`, `progress`) VALUES (?, ?, ?)', [openid, finalLibrary, text]);
  }

  console.log(`[app-auth] progress merged openid=${openid}`);
  return ok(res, { merged: true, libraryName: finalLibrary });
}

module.exports = { register, loginByName, me, mergeProgress, ensureTable };
