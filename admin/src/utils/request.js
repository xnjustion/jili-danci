/**
 * axios 封装：自动带管理员令牌、统一处理 code 与 401
 */
import axios from 'axios';
import { ElMessage } from 'element-plus';
import router from '../router';

const request = axios.create({
  baseURL: '/api',
  timeout: 15000
});

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) config.headers['x-token'] = token;
  return config;
});

request.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body.code === 0) return body.data;
    if (body.code === 401) {
      localStorage.removeItem('admin_token');
      ElMessage.error('登录已失效，请重新登录');
      router.push('/login');
    } else {
      ElMessage.error(body.msg || '请求失败');
    }
    return Promise.reject(new Error(body.msg || '请求失败'));
  },
  (error) => {
    ElMessage.error(error.message || '网络异常，请检查后端服务');
    return Promise.reject(error);
  }
);

export default request;
