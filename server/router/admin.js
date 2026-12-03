/**
 * 后台管理路由（统一前缀 /api/admin）
 * 登录接口不鉴权，其余全部经过 adminAuth
 */
const express = require('express');
const { wrap } = require('../utils/response');
const adminAuth = require('../middleware/adminAuth');
const rateLimit = require('../middleware/rateLimit');

const auth = require('../controller/admin/authController');
const fault = require('../controller/admin/faultController');
const doc = require('../controller/admin/docController');
const config = require('../controller/admin/configController');
const biz = require('../controller/admin/bizController');
const electric = require('../controller/admin/electricController');
const brand = require('../controller/admin/brandController');
const material = require('../controller/admin/materialController');

const router = express.Router();

// 管理员登录 / 改密
router.post('/login', rateLimit({ windowMs: 15 * 60_000, max: 10, message: '登录尝试过多，请 15 分钟后重试' }), wrap(auth.login));
router.put('/password', adminAuth, wrap(auth.changePassword));

// 以下全部需要管理员令牌
router.use(adminAuth);

// 仪表盘
router.get('/stats', wrap(biz.stats));

// 故障码
router.get('/fault/list', wrap(fault.list));
router.post('/fault', wrap(fault.create));
router.put('/fault/:id', wrap(fault.update));
router.delete('/fault/:id', wrap(fault.remove));

// 电工资料
router.get('/doc/list', wrap(doc.list));
router.get('/doc/:id', wrap(doc.detail));
router.post('/doc', wrap(doc.create));
router.put('/doc/:id', wrap(doc.update));
router.delete('/doc/:id', wrap(doc.remove));

// 系统配置
router.get('/config/list', wrap(config.list));
router.put('/config', wrap(config.save));
router.delete('/config/:key', wrap(config.remove));

// 电工工具箱：分类
router.get('/electric/category/list', wrap(electric.categoryList));
router.post('/electric/category', wrap(electric.categorySave));
router.delete('/electric/category/:id', wrap(electric.categoryRemove));

// 电工工具箱：分类下的条目
router.get('/electric/item/list', wrap(electric.itemList));
router.get('/electric/item/:id', wrap(electric.itemDetail));
router.post('/electric/item', wrap(electric.itemSave));
router.delete('/electric/item/:id', wrap(electric.itemRemove));

// 厂家品牌：品牌
router.get('/brand/list', wrap(brand.brandList));
router.post('/brand', wrap(brand.brandSave));
router.put('/brand/:id', wrap(brand.brandSave));
router.delete('/brand/:id', wrap(brand.brandRemove));

// 厂家品牌：型号资料
router.get('/brand/model/list', wrap(brand.modelList));
router.get('/brand/model/:id', wrap(brand.modelDetail));
router.post('/brand/model', wrap(brand.modelSave));
router.put('/brand/model/:id', wrap(brand.modelSave));
router.delete('/brand/model/:id', wrap(brand.modelRemove));

// 工控资料：分类
router.get('/material/category/list', wrap(material.categoryList));
router.post('/material/category', wrap(material.categorySave));
router.put('/material/category/:id', wrap(material.categorySave));
router.delete('/material/category/:id', wrap(material.categoryRemove));

// 工控资料：文档 / 文件夹
router.get('/material/doc/list', wrap(material.docList));
router.get('/material/doc/:id', wrap(material.docDetail));
router.post('/material/doc', wrap(material.docSave));
router.put('/material/doc/:id', wrap(material.docSave));
router.delete('/material/doc/:id', wrap(material.docRemove));

// 反馈
router.get('/feedback/list', wrap(biz.feedbackList));
router.delete('/feedback/:id', wrap(biz.feedbackRemove));

// 全量工单 / 计算记录（只读）
router.get('/ledger/list', wrap(biz.ledgerList));
router.get('/calc/list', wrap(biz.calcList));

module.exports = router;
