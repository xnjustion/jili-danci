/**
 * uni.request 封装
 * - 自动带令牌、自动拼域名、统一处理 code / 401 / 网络异常
 * - 成功时 resolve 的是后端的 data 字段，页面里不用再 res.data.data
 */
import { BASE_URL, API_PREFIX, TIMEOUT } from '@/config';

const TOKEN_KEY = 'gk_token';

export function getToken() {
  try {
    return uni.getStorageSync(TOKEN_KEY) || '';
  } catch (e) {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) uni.setStorageSync(TOKEN_KEY, token);
    else uni.removeStorageSync(TOKEN_KEY);
  } catch (e) {
    /* 忽略存储异常 */
  }
}

function toast(title) {
  uni.showToast({ title, icon: 'none', duration: 2200 });
}

export function request(options = {}) {
  const {
    url,
    method = 'GET',
    data = {},
    loading = false,
    silent = false,
    header = {}
  } = options;

  if (loading) uni.showLoading({ title: '加载中', mask: true });

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${API_PREFIX}${url}`,
      method,
      data,
      timeout: TIMEOUT,
      header: {
        'Content-Type': 'application/json',
        ...(getToken() ? { 'x-token': getToken() } : {}),
        ...header
      },
      success: (res) => {
        const body = res.data || {};
        if (res.statusCode === 200 && body.code === 0) {
          resolve(body.data);
          return;
        }
        if (body.code === 401) {
          setToken('');
          if (!silent) toast('登录已失效，请重新进入');
          reject(Object.assign(new Error(body.msg || '登录已失效'), { code: 401 }));
          return;
        }
        if (!silent) toast(body.msg || `请求失败(${res.statusCode})`);
        reject(Object.assign(new Error(body.msg || '请求失败'), { code: body.code, statusCode: res.statusCode }));
      },
      fail: (err) => {
        if (!silent) toast('网络异常，请检查后端服务或域名配置');
        reject(err);
      },
      complete: () => {
        if (loading) uni.hideLoading();
      }
    });
  });
}

export const http = {
  get: (url, data, options) => request({ url, method: 'GET', data, ...options }),
  post: (url, data, options) => request({ url, method: 'POST', data, ...options }),
  put: (url, data, options) => request({ url, method: 'PUT', data, ...options }),
  del: (url, data, options) => request({ url, method: 'DELETE', data, ...options })
};

export default request;
