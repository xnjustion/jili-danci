/**
 * 全部后端接口在这里集中声明，页面里只调 api.xxx，方便后面统一改名/加参数
 */
import { http } from '@/utils/request';

export const api = {
  // ---------- 登录 ----------
  login: (code) => http.post('/auth/login', { code }, { silent: true }),

  // ---------- 账号（用户名 + 密码） ----------
  appRegister: (payload) => http.post('/auth/register', payload, { silent: true }),
  appLogin: (payload) => http.post('/auth/ulogin', payload, { silent: true }),
  appMe: () => http.get('/auth/me', {}, { silent: true }),
  mergeProgress: (payload) => http.post('/auth/merge-progress', payload, { silent: true }),

  // ---------- 系统配置 ----------
  configAll: () => http.get('/config/all', {}, { silent: true }),

  // ---------- 反馈 ----------
  feedbackCreate: (content) => http.post('/feedback', { content })
};

export default api;
