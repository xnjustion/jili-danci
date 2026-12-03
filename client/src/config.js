/**
 * API 主机地址：
 * - H5 默认使用同源相对地址，由 Vite/Nginx 代理 /api 与 /english-api。
 * - 小程序/App 本地调试默认连开发机；真机或发布包用 VITE_API_BASE_URL 配置可访问的 HTTPS/LAN 地址。
 */
// #ifdef H5
const DEFAULT_API_BASE_URL = '';
// #endif
// #ifndef H5
const DEFAULT_API_BASE_URL = 'http://127.0.0.1:3000';
// #endif

export const BASE_URL = String(import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, '');
export const API_PREFIX = '/api';

/** 请求超时（毫秒） */
export const TIMEOUT = 15000;
