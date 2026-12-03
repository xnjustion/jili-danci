const express = require('express');
const { wrap } = require('../utils/response');
const { requireAuth } = require('../middleware/auth');
const c = require('../controller/feedbackController');

const router = express.Router();

// POST /api/feedback  { content }
router.post('/', requireAuth, wrap(c.create));

module.exports = router;
