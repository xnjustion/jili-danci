const express = require('express');
const { wrap } = require('../utils/response');
const c = require('../controller/authController');
const appAuth = require('../controller/appAuthController');
const rateLimit = require('../middleware/rateLimit');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// 小程序静默登录（微信 code -> openid）
// POST /api/auth/login  { code }
router.post('/login', rateLimit({ windowMs: 60_000, max: 30 }), wrap(c.login));

// 账号注册 / 登录（H5 与小程序通用）
// POST /api/auth/register  { username, password, nickname }
// POST /api/auth/ulogin    { username, password }
router.post('/register', rateLimit({ windowMs: 60_000, max: 10 }), wrap(appAuth.register));
router.post('/ulogin', rateLimit({ windowMs: 60_000, max: 15 }), wrap(appAuth.loginByName));

// GET /api/auth/me  当前账号信息
router.get('/me', requireAuth, wrap(appAuth.me));

// POST /api/auth/merge-progress  { progress, libraryName } 首次登录把本机进度并入账号
router.post('/merge-progress', requireAuth, wrap(appAuth.mergeProgress));

module.exports = router;
