/**
 * 全局配置：统一从 .env 读取，代码里不再出现任何硬编码的连接信息
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const toBool = (v) => String(v).toLowerCase() === 'true';
const isProduction = process.env.NODE_ENV === 'production';
const tokenSalt = process.env.TOKEN_SALT || 'jili_danci_default_salt';
const devMode = toBool(process.env.DEV_MODE);

if (isProduction) {
  if (tokenSalt.length < 32 || /change_me|default|gongkong|replace|example|random_secret/i.test(tokenSalt)) {
    throw new Error('生产环境必须配置至少 32 位随机 TOKEN_SALT');
  }
  if (devMode) throw new Error('生产环境禁止开启 DEV_MODE');
}

module.exports = {
  isProduction,
  port: Number(process.env.PORT || 3000),
  apiPrefix: '/api',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'gongkong',
    charset: 'utf8mb4'
  },

  // 令牌签名盐值，上线必须改
  tokenSalt,
  corsOrigins: String(process.env.CORS_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean),

  wx: {
    appid: process.env.WX_APPID || '',
    secret: process.env.WX_SECRET || ''
  },

  // 对外域名，用于拼接 CSV 导出等文件的绝对地址
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || '').replace(/\/$/, ''),

  // 开发模式：没有配置 appid 时允许用 code 换取虚拟 openid，方便本地联调
  devMode,

  // 上传/导出文件落盘目录
  publicDir: path.join(__dirname, '..', 'public')
};
