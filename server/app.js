/**
 * 叽里单词 后端入口
 * 启动：npm start（生产）/ npm run dev（开发，改动自动重启）
 *
 * 职责只有两件事：
 *   1. /api/*         账号、系统配置、反馈、发音
 *   2. /english-api/* 词典、翻译、朗读、新闻、学习进度同步
 * 词库与阅读页是静态资源，直接由 Express 托管。
 */
const path = require('path');
const express = require('express');
const cors = require('cors');

const config = require('./config');
const { checkConnection } = require('./config/db');
const apiRouter = require('./router');
const mountEnglishApi = require('./english-api');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

// 部署在 Nginx 后面时，保证 req.protocol / req.get('host') 拿到真实值
app.set('trust proxy', 1);
app.disable('x-powered-by');

// 前端通过同源代理访问时不需要跨域；直连场景只放行配置的站点和本机开发站点。
const localDevOrigins = new Set([
  'http://localhost:5173', 'http://127.0.0.1:5173',
  'http://localhost:5180', 'http://127.0.0.1:5180',
  'http://localhost:5181', 'http://127.0.0.1:5181'
]);
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin) || (!config.isProduction && localDevOrigins.has(origin))) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: false,
  maxAge: 600
}));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
mountEnglishApi(app);

// 极简访问日志，排查线上问题够用了
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    // 不记录 query，朗读接口会把整句文本放在查询参数里。
    console.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

// 静态资源：词库 JSON、阅读页等
app.use('/static', express.static(config.publicDir, { maxAge: '1h' }));
app.use('/english', express.static(path.join(config.publicDir, 'english'), { index: 'index.html', maxAge: '1h' }));

// 业务接口
app.use(config.apiPrefix, apiRouter);

// 根路径给个接口地图，方便浏览器里直接确认部署成功
app.get('/', (req, res) => {
  res.json({
    code: 0,
    msg: '叽里单词后端服务运行中',
    data: {
      service: 'jili-danci-server',
      apiPrefix: config.apiPrefix,
      health: `${config.apiPrefix}/health`,
      modules: ['auth', 'config', 'feedback', 'tts'],
      english: '/english-api/health',
      reader: '/english/'
    }
  });
});

app.use(notFound);
app.use(errorHandler);

app.listen(config.port, async () => {
  console.log('========================================');
  console.log(` 叽里单词后端已启动：http://127.0.0.1:${config.port}`);
  console.log(` 接口前缀：${config.apiPrefix}    健康检查：${config.apiPrefix}/health`);
  console.log(` 英语接口：/english-api    开发模式：${config.devMode ? '开启' : '关闭'}`);
  console.log('========================================');
  await checkConnection();
});

module.exports = app;