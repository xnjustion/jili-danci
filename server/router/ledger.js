const express = require('express');
const { wrap } = require('../utils/response');
const { requireAuth } = require('../middleware/auth');
const c = require('../controller/ledgerController');

const router = express.Router();

router.use(requireAuth);

// GET /api/ledger/export           导出 CSV，返回下载地址
router.get('/export', wrap(c.exportCsv));

// GET /api/ledger/list?keyword=风机&page=1
router.get('/list', wrap(c.list));

// POST /api/ledger                 新增工单
router.post('/', wrap(c.create));

// PUT /api/ledger/:id              修改工单
router.put('/:id', wrap(c.update));

// DELETE /api/ledger/:id           删除工单
router.delete('/:id', wrap(c.remove));

// GET /api/ledger/:id              工单详情
router.get('/:id', wrap(c.detail));

module.exports = router;
