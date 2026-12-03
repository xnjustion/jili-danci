/**
 * 发音接口：英文单词/短语转 mp3
 */
const express = require('express');
const { tts } = require('../controller/ttsController');

const router = express.Router();

router.get('/', tts);

module.exports = router;
