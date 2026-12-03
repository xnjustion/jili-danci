const express = require('express');
const { wrap } = require('../utils/response');
const { optionalAuth } = require('../middleware/auth');
const c = require('../controller/docController');

const router = express.Router();

// GET /api/doc/categories
router.get('/categories', wrap(c.categories));

// GET /api/doc/list?category=强电&keyword=电机&page=1
router.get('/list', wrap(c.list));

// GET /api/doc/:id   带令牌时会多返回一个 collected 字段
router.get('/:id', optionalAuth, wrap(c.detail));

module.exports = router;
