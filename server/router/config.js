const express = require('express');
const { wrap } = require('../utils/response');
const c = require('../controller/configController');

const router = express.Router();

// GET /api/config/all    一次性拿全部配置（公告、首页文案、联系方式、免责声明）
router.get('/all', wrap(c.getAll));

// GET /api/config/:key   单独拿某一项，如 /api/config/notice
router.get('/:key', wrap(c.getOne));

module.exports = router;
