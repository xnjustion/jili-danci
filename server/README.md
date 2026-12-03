# 后端服务（Express + MySQL）

## 一、环境变量

复制 `.env.example` 为 `.env`，逐项填好：

| 变量 | 说明 |
|---|---|
| `PORT` | 服务端口，默认 3000 |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | MySQL 连接信息，库名建议 `gongkong` |
| `TOKEN_SALT` | 令牌签名盐值，**上线必须换成随机长字符串** |
| `WX_APPID` / `WX_SECRET` | 小程序 appid 与 secret，用于 code 换 openid；不填则只能开发模式登录 |
| `PUBLIC_BASE_URL` | 对外域名，用于 CSV 导出地址；留空则由请求头推导 |
| `DEV_MODE` | `true` 时允许用 code 生成虚拟 openid（本地联调用），上线改 `false` |
| `CORS_ORIGINS` | 逗号分隔的 H5/管理后台来源；同源 Nginx 代理时可留空 |

生产启动会拒绝占位令牌盐和 `DEV_MODE=true`。请为 `TOKEN_SALT` 设置至少 32 位随机值。

## 二、初始化数据库

```bash
mysql -u root -p < sql/init.sql
```

建库 `gongkong`、10 张表（9 业务 + 1 管理员）、演示数据。库表结构已定型，后期不需要改。
已经建过库的，单独执行 `mysql -u root -p < sql/admin.sql` 补管理员表即可。

电工工具箱的两张表（`electric_category` 分类 / `electric_item` 图文条目）在 `sql/electric.sql`，
建完库再执行一次；脚本会先删表重建，所以可以反复跑，里面已带 17 个分类和 34 条图文种子。

## 三、启动

```bash
npm install
npm start        # 生产
npm run dev      # 开发，改文件自动重启
```

启动日志会打印端口，并自检数据库连接（连不上只告警，不阻塞启动，方便先调前端）。

## 四、接口自测

```bash
node scripts/smoke.js
```

会依次验证：登录、系统配置、故障码（列表/详情/搜索）、资料（分类/列表/详情）、
计算记录增删查、收藏切换、工单增改查删、CSV 导出下载、反馈提交、未登录拦截。
结束后会删掉自己写入的测试数据（反馈记录保留）。

## 五、目录约定

```
app.js              入口：CORS、JSON、访问日志、/static 静态、/api 路由、404、错误处理
config/index.js     读 .env
config/db.js        mysql2 连接池：query / queryOne / execute / transaction
controller/*.js     小程序业务逻辑（每个文件对应一个业务模块）
controller/admin/   后台管理控制器（登录、故障码、资料、配置、反馈/台账/记录）
router/*.js         路由，统一在 router/index.js 挂到 /api；admin.js 挂 /api/admin
middleware/auth.js  requireAuth / optionalAuth，令牌来自 x-token 或 Authorization
middleware/adminAuth.js 管理员鉴权，令牌主体必须带 admin: 前缀
middleware/error.js 全局错误，把 MySQL 常见错误码翻译成中文提示
utils/response.js   ok / fail / wrap
utils/token.js      无状态令牌签名与校验
utils/adminPassword.js PBKDF2 管理员密码校验；历史 MD5 哈希在登录成功后自动升级
middleware/rateLimit.js 登录接口的轻量频率限制
utils/paging.js     分页参数解析与列表结构
utils/csv.js        CSV 生成（带 UTF-8 BOM，Excel 不乱码）
public/exports/     CSV 导出落盘目录
```

写操作统一用 `execute()` 拿 `insertId / affectedRows`，读操作用 `query()/queryOne()`。
所有 SQL 里的 `desc` 字段都加了反引号（`desc` 是 MySQL 保留字，不加会报错）。

## 六、部署到 Linux（宝塔 + PM2 + Nginx + HTTPS）

### 1. 上传与安装

```bash
cd /www/wwwroot/gongkong
npm install --production
```

宝塔「软件商店」装 Node 18+ 与 PM2 管理器，或手动：

```bash
npm i -g pm2
pm2 start app.js --name gongkong-api
pm2 save && pm2 startup
```

### 2. 建库

宝塔面板 → 数据库 → 新建 `gongkong`（utf8mb4），再用 phpMyAdmin 导入 `sql/init.sql`，
或用命令行 `mysql -u 用户名 -p 库名 < sql/init.sql`。

### 3. Nginx 反向代理

在站点配置里加（注意 `proxy_pass` 末尾不要带 `/`，否则会把 `/api` 前缀吃掉）：

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /english-api/ {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /static/ {
    proxy_pass http://127.0.0.1:3000;
}
```

`app.js` 已设置 `trust proxy`，Nginx 转发后 `req.protocol` 能取到 https。

管理后台是独立静态工程：把 `admin/dist` 上传到单独目录（如 `/www/wwwroot/gongkong-admin`），
用同一个 `/api/` 反代即可，具体配置见 `admin/README.md`。建议管理后台只对常用 IP 放行。

### 4. HTTPS

宝塔「SSL」申请 Let's Encrypt 证书并开启强制 HTTPS。微信小程序只允许 https 域名，
且域名要备案，再到小程序后台「开发管理 → 服务器域名」把域名加到 request 合法域名。

### 5. 上线检查

- `.env` 里 `DEV_MODE=false`、`TOKEN_SALT` 换成随机值、`PUBLIC_BASE_URL=https://你的域名`
- 服务器安全组只放 80/443，3000 端口不要对外
- `node scripts/smoke.js` 用线上地址再跑一遍：`SMOKE_BASE=https://你的域名 node scripts/smoke.js`
