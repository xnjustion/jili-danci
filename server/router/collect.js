const express = require('express');
const { wrap } = require('../utils/response');
const { requireAuth } = require('../middleware/auth');
const c = require('../controller/collectController');

const router = express.Router();

router.use(requireAuth);

// POST /api/collect/add     { type, target_id }
router.post('/add', wrap(c.add));

// POST /api/collect/remove  { type, target_id }
router.post('/remove', wrap(c.remove));

// POST /api/collect/toggle  { type, target_id }  收藏按钮一键切换
router.post('/toggle', wrap(c.toggle));

// GET /api/collect/check?type=doc&target_id=3
router.get('/check', wrap(c.check));

// GET /api/collect/list?type=doc&page=1
router.get('/list', wrap(c.list));

module.exports = router;
