/**
 * 路由总入口：所有子路由在这里统一挂载，便于一眼看清接口地图
 */
const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth'));
router.use('/admin', require('./admin'));
router.use('/config', require('./config'));
router.use('/fault', require('./fault'));
router.use('/brand', require('./brand'));
router.use('/material', require('./material'));
router.use('/doc', require('./doc'));
router.use('/electric', require('./electric'));
router.use('/calc', require('./calc'));
router.use('/collect', require('./collect'));
router.use('/ledger', require('./ledger'));
router.use('/feedback', require('./feedback'));
router.use('/tts', require('./tts'));

/** 健康检查：部署后先访问这个确认服务活着 */
router.get('/health', (req, res) => {
  res.json({ code: 0, msg: 'ok', data: { time: new Date().toISOString() } });
});

module.exports = router;
