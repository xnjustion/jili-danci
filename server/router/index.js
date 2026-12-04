/**
 * 路由总入口：小程序在线能力（账号 / 配置 / 反馈 / 发音）
 * 英语学习接口在 server/english-api.js，单独挂在 /english-api。
 */
const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth'));
router.use('/config', require('./config'));
router.use('/feedback', require('./feedback'));
router.use('/tts', require('./tts'));

/** 健康检查：部署后先访问这个确认服务活着 */
router.get('/health', (req, res) => {
  res.json({ code: 0, msg: 'ok', data: { time: new Date().toISOString() } });
});

module.exports = router;