/**
 * 厂家品牌资料公共路由（小程序端，免登录可读）
 * 挂在 /api/brand 下
 */
const express = require('express');
const { wrap } = require('../utils/response');
const c = require('../controller/brandController');

const router = express.Router();

// GET /api/brand/brands                 品牌卡片列表
router.get('/brands', wrap(c.brands));

// GET /api/brand/categories?brand_id=3  品牌下有资料的品类
router.get('/categories', wrap(c.categories));

// GET /api/brand/models?brand_id=3&category=变频器&keyword=
router.get('/models', wrap(c.models));

// GET /api/brand/:id                    型号说明书详情
router.get('/:id', wrap(c.detail));

module.exports = router;
