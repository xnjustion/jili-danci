/**
 * 电工工具箱公共路由（小程序端，免登录可读）
 * 挂在 /api/electric 下
 */
const express = require('express');
const { wrap } = require('../utils/response');
const c = require('../controller/electricController');

const router = express.Router();

// GET /api/electric/categories   首页分类网格
router.get('/categories', wrap(c.categories));

// GET /api/electric/items?category_id=1&page=1&keyword=xx
router.get('/items', wrap(c.items));

// GET /api/electric/item/:id     条目详情
router.get('/item/:id', wrap(c.detail));

module.exports = router;
