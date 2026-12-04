# 叽里单词 · 英语背词小程序

<p align="center">
  <img src="client/src/static/brand/avatar-bird.png" width="132" alt="叽里单词">
</p>

<p align="center">每天几张词卡，把单词真正记进脑子里。</p>

微信小程序形态的英语背词工具：打开就能背，不登录也能用；登录后学习记录可以跨设备同步。前后端分离，跑在自己的服务器上，不依赖微信云开发。

- 前端：UniApp Vue3 + Vite + uview-plus + Pinia + SCSS（mp-weixin / H5）
- 后端：Node.js 18+ / Express + MySQL 8.0
- 数据：词库随服务端静态托管，学习记录默认存本机，登录后走 `/english-api/progress` 同步

## 功能

| 模块 | 说明 |
| --- | --- |
| 今日词卡 | 每日固定一组词，翻转看释义与例句，点 🔊 听发音 |
| 考纲词库 | 新概念英语第 1–4 册、PETS-3 词表，可切换词库与进度 |
| 生活英语场景 | 分场景的情景对话，逐句发音，支持跟读录音识别 |
| 英语新闻与阅读 | 拉取英文新闻列表，点开逐段阅读，可显示逐行译文、点词查义 |
| 常用词组 | 高频搭配速查 |
| 快速猜词 | 限时猜词小游戏，巩固词义 |
| 英文跟打 | 照着例句跟打，练拼写与手感 |

阅读页另有「导入或粘贴文章」：支持 TXT / PDF / DOCX / 图片 OCR，也支持导入自己的词表（JSON / XLSX / TXT）。翻译与语音识别走你自己的 AI 服务配置（Base URL + 模型 + API Key），Key 只存在本机。

## 目录结构

```
├─ client/                  小程序前端（UniApp）
│  ├─ src/pages/english/    背单词主页（今日词卡、场景、新闻、跟打等全部模块）
│  ├─ src/pages/mine/       我的（头像、学习统计、设置入口）
│  ├─ src/pages/auth/       登录 / 注册
│  ├─ src/pages/feedback/   反馈建议
│  ├─ src/pages/about/      关于我们
│  ├─ src/pages/disclaimer/ 免责声明
│  ├─ src/config.js         API 地址（VITE_API_BASE_URL）/ 前缀 / 超时
│  ├─ src/utils/request.js  请求封装（自动带令牌）
│  ├─ src/store/            Pinia（登录态、公告）
│  └─ src/static/           图标、tabbar、品牌图（含头像小鸟 avatar-bird.png）
├─ server/                  后端
│  ├─ app.js                入口（CORS / 静态资源 / 业务路由 / 错误处理）
│  ├─ english-api.js        英语学习接口（词典、翻译、朗读、新闻、进度同步…）
│  ├─ config/               配置与 MySQL 连接池（全部读 .env）
│  ├─ router/ controller/   早期工控资料模块的路由与控制器（见下方说明）
│  ├─ public/english/       英语学习静态资源：词库 JSON（data/nce）、朗读与阅读页
│  ├─ sql/                  建库脚本（init.sql 等）
│  └─ scripts/smoke.js      接口冒烟测试
├─ admin/                   管理后台（Vue3 + Element Plus，独立 Web 工程）
├─ tools/                   本机启动 / 停止脚本（PowerShell）
└─ README.md                本文件
```

## 一、本地跑起来

### 1. 起后端（MySQL 8.0 + Node 18+）

```bash
cd server
cp .env.example .env      # 填 DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME
npm install
npm start                 # 或 npm run dev，改动自动重启
```

浏览器打开 `http://127.0.0.1:3000` 能看到接口地图，说明服务活着；`/api/health` 为健康检查。

需要数据库表时先导入脚本：

```bash
mysql -u root -p < server/sql/init.sql
```

### 2. 编小程序

```bash
cd client
npm install
npm run dev:mp-weixin     # 开发包，产物在 dist/dev/mp-weixin
npm run build:mp-weixin   # 正式包，产物在 dist/build/mp-weixin
```

用微信开发者工具「导入项目」选产物目录，详情 → 本地设置 → 勾选「不校验合法域名」（本地默认连 `http://127.0.0.1:3000`）。真机或发布包需在 `client/.env` 配 `VITE_API_BASE_URL`，且必须是 HTTPS 域名。

### 3. H5 预览

```bash
cd client
npm run dev:h5            # 默认 5180 端口，hash 路由
```

H5 默认同源，由 Vite 代理 `/api` 与 `/english-api` 到 3000 端口；上线时 Nginx 需代理这两个路径。

### 4. 管理后台

```bash
cd admin
npm install
npm run dev               # 默认 5173
```

生产构建 `npm run build` 后由 Nginx 直接托管静态文件。

## 二、接口

### 英语学习接口（前缀 `/english-api`，13 个）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 英语服务健康检查 |
| GET | `/dict` | 单词释义查询（`?w=word`） |
| GET | `/word` | 词卡数据（含例句，`?w=word`） |
| GET | `/examples` | 常用例句 |
| GET | `/tts` | 朗读音频（`?text=...&accent=2`） |
| POST | `/speech` | 语音识别（跟读练习，需自备 AI 服务 Key） |
| POST | `/translate` | 逐段翻译（AI 大模型 / 免费机器翻译两种引擎） |
| POST | `/import` | 文档识别与词表导入（base64 传文件） |
| GET | `/news` | 英语新闻列表 |
| GET | `/article` | 按 URL 抓取文章并切段 |
| GET | `/img` | 图片代理 |
| GET / POST | `/progress` | 学习进度读取 / 上报（按 deviceId 或登录账号） |

### 业务接口（前缀 `/api`）

仍保留早期工控资料模块（`auth / config / fault / brand / material / doc / electric / calc / collect / ledger / feedback / tts`）与 `/api/admin/*` 管理接口。**前端已不再调用这些模块**，它们不影响英语功能的运行，属于待清理的历史代码；建库脚本与后台页面也一并保留，需要时可删除。

## 三、数据与隐私

- 学习记录、导入的词表、AI 服务 Key 默认只写在本机 `uni.setStorageSync`，不上传。
- 只有登录后，学习进度才按 `deviceId` / 账号上报到 `/english-api/progress` 做多设备同步。
- 后端所有数据库凭据从 `server/.env` 读取，`.env` 不入库；仓库内不含任何账号密码。

## 四、免责声明

本小程序提供的单词释义、例句与学习数据仅供学习参考，请以权威词典和教材为准；学习记录默认保存在本机，登录账号后可同步。