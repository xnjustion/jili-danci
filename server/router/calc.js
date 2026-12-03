const express = require('express');
const { wrap } = require('../utils/response');
const { requireAuth } = require('../middleware/auth');
const c = require('../controller/calcController');

const router = express.Router();

router.use(requireAuth);

// POST /api/calc        { type, content, result }
router.post('/', wrap(c.save));

// GET /api/calc/list?type=三相电工&page=1
router.get('/list', wrap(c.list));

// DELETE /api/calc/:id
router.delete('/:id', wrap(c.remove));

module.exports = router;
