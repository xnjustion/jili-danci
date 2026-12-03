/**
 * 后台全部接口集中声明，页面只调这里的方法
 */
import request from '../utils/request';

// 登录 / 改密
export const login = (data) => request.post('/admin/login', data);
export const changePassword = (data) => request.put('/admin/password', data);

// 仪表盘
export const getStats = () => request.get('/admin/stats');

// 故障码
export const faultList = (params) => request.get('/admin/fault/list', { params });
export const faultCreate = (data) => request.post('/admin/fault', data);
export const faultUpdate = (id, data) => request.put(`/admin/fault/${id}`, data);
export const faultRemove = (id) => request.delete(`/admin/fault/${id}`);

// 电工资料
export const docList = (params) => request.get('/admin/doc/list', { params });
export const docDetail = (id) => request.get(`/admin/doc/${id}`);
export const docCreate = (data) => request.post('/admin/doc', data);
export const docUpdate = (id, data) => request.put(`/admin/doc/${id}`, data);
export const docRemove = (id) => request.delete(`/admin/doc/${id}`);

// 电工工具箱：分类（首页网格）
export const electricCategoryList = () => request.get('/admin/electric/category/list');
export const electricCategorySave = (data) => request.post('/admin/electric/category', data);
export const electricCategoryRemove = (id) => request.delete(`/admin/electric/category/${id}`);

// 电工工具箱：分类下的图文条目
export const electricItemList = (params) => request.get('/admin/electric/item/list', { params });
export const electricItemDetail = (id) => request.get(`/admin/electric/item/${id}`);
export const electricItemSave = (data) => request.post('/admin/electric/item', data);
export const electricItemRemove = (id) => request.delete(`/admin/electric/item/${id}`);

// 厂家品牌：品牌
export const brandList = () => request.get('/admin/brand/list');
export const brandSave = (data) => request.post('/admin/brand', data);
export const brandUpdate = (id, data) => request.put(`/admin/brand/${id}`, data);
export const brandRemove = (id) => request.delete(`/admin/brand/${id}`);

// 厂家品牌：型号资料
export const brandModelList = (params) => request.get('/admin/brand/model/list', { params });
export const brandModelDetail = (id) => request.get(`/admin/brand/model/${id}`);
export const brandModelSave = (data) => request.post('/admin/brand/model', data);
export const brandModelUpdate = (id, data) => request.put(`/admin/brand/model/${id}`, data);
export const brandModelRemove = (id) => request.delete(`/admin/brand/model/${id}`);

// 工控资料：分类
export const materialCategoryList = () => request.get('/admin/material/category/list');
export const materialCategorySave = (data) => request.post('/admin/material/category', data);
export const materialCategoryUpdate = (id, data) => request.put(`/admin/material/category/${id}`, data);
export const materialCategoryRemove = (id) => request.delete(`/admin/material/category/${id}`);

// 工控资料：文档 / 文件夹
export const materialDocList = (params) => request.get('/admin/material/doc/list', { params });
export const materialDocDetail = (id) => request.get(`/admin/material/doc/${id}`);
export const materialDocSave = (data) => request.post('/admin/material/doc', data);
export const materialDocUpdate = (id, data) => request.put(`/admin/material/doc/${id}`, data);
export const materialDocRemove = (id) => request.delete(`/admin/material/doc/${id}`);

// 系统配置
export const configList = () => request.get('/admin/config/list');
export const configSave = (data) => request.put('/admin/config', data);
export const configRemove = (key) => request.delete(`/admin/config/${encodeURIComponent(key)}`);

// 用户反馈
export const feedbackList = (params) => request.get('/admin/feedback/list', { params });
export const feedbackRemove = (id) => request.delete(`/admin/feedback/${id}`);

// 全量工单 / 计算记录（只读）
export const ledgerList = (params) => request.get('/admin/ledger/list', { params });
export const calcList = (params) => request.get('/admin/calc/list', { params });
