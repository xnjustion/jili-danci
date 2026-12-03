const express = require('express');
const { wrap } = require('../utils/response');
const c = require('../controller/faultController');

const router = express.Router();

// GET /api/fault/brands
router.get('/brands', wrap(c.brands));

// GET /api/fault/list?brand=三菱&type=变频器&keyword=E.OC&page=1&pageSize=10
router.get('/list', wrap(c.list));

// GET /api/fault/:id
router.get('/:id', wrap(c.detail));

module.exports = router;
