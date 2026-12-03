const crypto = require('crypto');
const { md5 } = require('./token');

const PREFIX = 'p2$';
const ITERATIONS = 210_000;
const KEY_BYTES = 12;
const SALT_BYTES = 8; // 64-bit random salt + 96-bit key stays within VARCHAR(32)

function derive(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(String(password), salt, ITERATIONS, KEY_BYTES, 'sha256', (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const key = await derive(password, salt);
  return PREFIX + salt.toString('base64url') + key.toString('base64url');
}

async function verifyPassword(password, stored) {
  const value = String(stored || '');
  if (value.startsWith(PREFIX) && (value.length === 30 || value.length === 31)) {
    try {
      // Read both the current 8-byte salt format and the earlier compact 4-byte format.
      const saltChars = value.length === 30 ? 11 : 6;
      const salt = Buffer.from(value.slice(3, 3 + saltChars), 'base64url');
      const expected = Buffer.from(value.slice(3 + saltChars), 'base64url');
      const expectedSaltBytes = value.length === 30 ? 8 : 4;
      if (salt.length !== expectedSaltBytes) return { valid: false, needsRehash: false };
      const actual = await derive(password, salt);
      const valid = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
      return { valid, needsRehash: valid && value.length === 31 };
    } catch (_) {
      return { valid: false, needsRehash: false };
    }
  }

  // Upgrade existing 32-character MD5 hashes after a successful login.
  const legacy = Buffer.from(value, 'hex');
  const actual = Buffer.from(md5(password), 'hex');
  const valid = legacy.length === actual.length && crypto.timingSafeEqual(legacy, actual);
  return { valid, needsRehash: valid };
}

module.exports = { hashPassword, verifyPassword };
