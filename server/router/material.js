/**
 * 工控资料公共路由（小程序端，免登录可读）
 * 挂在 /api/material 下
 */
const express = require('express');
const { wrap } = require('../utils/response');
const c = require('../controller/materialController');

const router = express.Router();

// GET /api/material/categories                 分类网格列表
router.get('/categories', wrap(c.categories));

// GET /api/material/list?category_id=2&keyword= 分类下文档/文件夹列表
router.get('/list', wrap(c.list));

// GET /api/material/:id                         文档详情
router.get('/:id', wrap(c.detail));

module.exports = router;
