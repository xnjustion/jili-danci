# 电气学习助手 · 微信小程序

面向电工学员与现场人员的学习和工作助手：分阶段课程与随堂自测、接线仿真、器件百科、故障码速查、常用计算器、资料库与维保工单台账。
前后端完全分离，跑在自己的服务器上，不依赖微信云开发，后期可直接扩展到 APP / H5 / 公众号。

- 前端：UniApp Vue3 + Vite + uview-plus 3.8（uView 的 Vue3 版本）+ Pinia + SCSS
- 后端：Node.js 18+ / Express + MySQL 8.0（RESTful + CORS + 本地文件存储）
- 小程序端：微信小程序（mp-weixin），支持 H5 预览

### 学习中心

「电工」页提供基础电学、继电器控制、PLC 入门三条学习路径，共 9 节短课。每课带随堂自测与答案解释，答对后本机记录完成进度；学习内容无需登录或连接后端。课程用于原理学习，不替代设备说明书、适用标准、持证培训或现场作业规程。

### 器件百科与接线练习

器件百科现有 42 种器件图示与详情；其中 40 种可加入接线练习画布，支持端子拖线、状态切换和本地草稿保存。底盒、配电箱等纯结构件保留为资料条目，不作为电气元件仿真。练习中的保护器和传感器行为为逻辑示意，不计算真实电气参数、保护配合或设备安全等级。

## 目录结构

```
E:\工控助手
├─ README.md                 ← 本文件：总览、联调步骤、接口清单、验证记录
├─ server\                   后端
│  ├─ app.js                 入口（CORS / 静态资源 / 路由 / 错误处理）
│  ├─ config\                配置与 MySQL 连接池
│  ├─ controller\            8 个业务控制器
│  ├─ router\                路由（统一挂 /api）
│  ├─ middleware\            鉴权、404 与全局错误
│  ├─ utils\                 统一返回、令牌、分页、CSV
│  ├─ sql\init.sql           10 张表 + 演示数据（一次建齐，后期不用改结构）
│  ├─ sql\electric.sql       电工工具箱分类/条目表（含 17 分类 34 条目种子，可重复执行）
│  ├─ sql\brand.sql          厂家品牌 + 型号说明书表（8 品牌 23 型号种子，可重复执行）
│  ├─ sql\material.sql       工控资料分类 + 文档表（24 分类、文件夹/文档种子，可重复执行）
│  ├─ sql\admin.sql          管理后台单独迁移脚本（已建库时补管理员表用）
│  ├─ scripts\smoke.js       全部接口的冒烟测试（建库后跑）
│  └─ public\                静态资源（exports 目录存 CSV 导出）
├─ client\                   小程序前端
│  ├─ src\pages\             多个功能页（4 个 tab + 学习、仿真、器件、报价等子页）
│  ├─ src\components\        故障码列表 / 资料列表公共组件
│  ├─ src\utils\             请求封装 + calculators.js（10 个计算器核心）
│  ├─ src\store\             Pinia（登录态、公告）
│  ├─ src\static\tabbar\     8 张 tabbar 图标（脚本生成）
│  ├─ tools\                 图标生成脚本、计算器公式自测脚本
│  └─ dist\build\mp-weixin\  已构建好的小程序包（可直接导入微信开发者工具）
└─ admin\                    后台管理系统（Vue3 + Element Plus，独立 Web 工程）
   ├─ src\views\             登录、布局、仪表盘及 8 个管理页（含电工工具箱分类/条目编辑）
   ├─ src\api\               管理接口集中声明
   ├─ README.md              部署方式（Nginx 静态托管）
   └─ dist\                  已构建好的静态包，Nginx 直接托管
```

## 一、本地三步跑起来

### 1. 装库 + 导表（MySQL 8.0）

```bash
mysql -u root -p < server/sql/init.sql
```

会创建 `gongkong` 库、10 张表和一批演示数据（4 条系统配置、3 篇资料、21 条故障码、1 个管理员账号）。

电工工具箱的分类和图文内容在单独脚本里，建完库再执行一次：

```bash
mysql -u root -p gongkong < server/sql/electric.sql
```

厂家品牌与型号说明书资料在另一个脚本里，建完库再执行一次（可重复执行）：

```bash
mysql -u root -p gongkong < server/sql/brand.sql
```

工控资料分类与文档库在另一个脚本里，建完库再执行一次（可重复执行）：

```bash
mysql -u root -p gongkong < server/sql/material.sql
```

会建 `electric_category` / `electric_item` 两张表，并灌入 17 个分类、34 条图文（已剔除 AI 识别、电子电路仿真、高压电工基础、电工考试习题等不合规项）。

### 2. 起后端

```bash
cd server
copy .env.example .env    # 改成自己的 DB_USER / DB_PASSWORD
npm install
npm start                 # http://127.0.0.1:3000 ，健康检查 /api/health
```

`npm run dev` 会在改动后自动重启。浏览器打开 `http://127.0.0.1:3000` 能看到接口地图，说明服务活着。

### 3. 编小程序

```bash
cd client
npm install
npm run dev:mp-weixin     # 产物在 dist/dev/mp-weixin
```

用微信开发者工具「导入项目」选 `client/dist/dev/mp-weixin`，
详情 → 本地设置 → 勾选 **不校验合法域名**（本地默认 `http://127.0.0.1:3000`）。真机调试需在 `client/.env` 设置 `VITE_API_BASE_URL=http://电脑局域网IP:3000`；发布包设置为备案的 HTTPS API 域名。

`npm run build:mp-weixin` 是正式包，产物在 `dist/build/mp-weixin`（本次已构建好，可直接导入预览）。

H5 默认使用同源 `/api` 与 `/english-api` 地址，开发时由 Vite 代理到 3000 端口；上线时 Nginx 需同时代理这两个路径。小程序/App 的 API 主机地址由 `VITE_API_BASE_URL` 配置。

## 二、接口清单（前缀 /api，共 21 个）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/auth/login` | 否 | code 换 openid 与令牌；未配 appid 时走开发模式 |
| GET | `/health` | 否 | 健康检查 |
| GET | `/config/all` | 否 | 一次性拿全部系统配置 |
| GET | `/config/:key` | 否 | 单项配置（notice / contact / disclaimer…） |
| GET | `/fault/brands` | 否 | 品牌 + 设备类型聚合（带数量） |
| GET | `/fault/list` | 否 | 品牌、类型、关键词筛选 + 分页 |
| GET | `/fault/:id` | 否 | 故障码详情 |
| GET | `/brand/brands` | 否 | 厂家品牌卡片列表（带变频器/PLC 型号数） |
| GET | `/brand/categories` | 否 | 某品牌下有资料的品类（变频器/PLC） |
| GET | `/brand/models` | 否 | 品牌 + 品类下的型号列表（可搜型号） |
| GET | `/brand/:id` | 否 | 型号说明书详情 |
| GET | `/material/categories` | 否 | 工控资料分类网格列表（带文档数） |
| GET | `/material/list` | 否 | 分类下文件夹/文档列表（可关键词搜索） |
| GET | `/material/:id` | 可选 | 资料文档详情，带令牌时返回 `collected` |
| GET | `/doc/categories` | 否 | 资料分类聚合 |
| GET | `/doc/list` | 否 | 分类、关键词筛选 + 分页 |
| GET | `/doc/:id` | 可选 | 资料详情，带令牌时返回 `collected` |
| POST | `/calc` | 是 | 保存计算记录 |
| GET | `/calc/list` | 是 | 我的计算记录 |
| DELETE | `/calc/:id` | 是 | 删除记录 |
| POST | `/collect/add` | 是 | 收藏 |
| POST | `/collect/remove` | 是 | 取消收藏 |
| POST | `/collect/toggle` | 是 | 收藏一键切换（前端用这个） |
| GET | `/collect/check` | 是 | 查是否已收藏 |
| GET | `/collect/list` | 是 | 我的收藏（自动补齐标题） |
| POST | `/ledger` | 是 | 新增工单 |
| GET | `/ledger/list` | 是 | 工单列表（关键词 + 分页） |
| GET | `/ledger/:id` | 是 | 工单详情 |
| PUT | `/ledger/:id` | 是 | 修改工单 |
| DELETE | `/ledger/:id` | 是 | 删除工单 |
| GET | `/ledger/export` | 是 | 导出我的全部工单为 CSV，返回下载地址 |
| POST | `/feedback` | 是 | 提交反馈（每人每天上限 5 条） |

统一返回：`{ code, msg, data }`，`code=0` 成功，`401` 为登录失效。
令牌放在请求头 `x-token`，前端封装已自动带上。

### 管理接口（前缀 /api/admin，共 24 个，全部需要管理员令牌，登录除外）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/admin/login` | 管理员登录，返回管理员令牌 |
| PUT | `/admin/password` | 修改密码 |
| GET | `/admin/stats` | 仪表盘统计 |
| GET/POST | `/admin/fault/list`、`/admin/fault` | 故障码分页 / 新增 |
| PUT/DELETE | `/admin/fault/:id` | 故障码修改 / 删除 |
| GET | `/admin/doc/list`、`/admin/doc/:id` | 资料分页 / 详情（含正文） |
| POST/PUT/DELETE | `/admin/doc`、`/admin/doc/:id` | 资料新增 / 修改 / 删除 |
| GET/PUT/DELETE | `/admin/config/list`、`/admin/config`、`/admin/config/:key` | 配置查看 / 保存 / 删除 |
| GET/DELETE | `/admin/feedback/list`、`/admin/feedback/:id` | 反馈列表 / 删除 |
| GET | `/admin/ledger/list`、`/admin/calc/list` | 全量工单 / 计算记录（只读） |
| GET/POST | `/admin/electric/category/list`、`/admin/electric/category` | 电工分类列表 / 新增或修改 |
| DELETE | `/admin/electric/category/:id` | 删除分类（连带清理该分类下的条目） |
| GET/POST | `/admin/electric/item/list`、`/admin/electric/item` | 分类下条目列表 / 新增或修改 |
| GET/DELETE | `/admin/electric/item/:id` | 条目正文详情 / 删除条目 |
| GET/POST/PUT/DELETE | `/admin/brand/list`、`/admin/brand`、`/admin/brand/:id` | 品牌列表 / 新增或修改 / 删除（连带型号） |
| GET/POST/PUT/DELETE | `/admin/brand/model/list`、`/admin/brand/model`、`/admin/brand/model/:id` | 型号资料列表 / 新增或修改 / 删除 |
| GET/POST/PUT/DELETE | `/admin/material/category/list`、`/admin/material/category`、`/admin/material/category/:id` | 资料分类列表 / 新增或修改 / 删除（连带文档） |
| GET/POST/PUT/DELETE | `/admin/material/doc/list`、`/admin/material/doc`、`/admin/material/doc/:id` | 文件夹/文档列表 / 新增或修改 / 删除 |

## 三、数据库（10 张表，已定型）

9 张业务表：`fault_code` 故障码 / `electric_doc` 电工资料 / `calc_history` 计算记录 /
`user_collect` 收藏 / `user_ledger` 维保工单 / `feedback` 反馈 / `system_config` 系统配置 /
`electric_category` 电工工具箱分类 / `electric_item` 分类下的图文条目；
外加 1 张后台表 `admin_user` 管理员账号（小程序不访问）。

品牌资料链路单独两张表（种子在 `sql/brand.sql`）：`brand` 厂家品牌 /
`brand_model` 品牌×品类×型号与说明书要点；链路为 品牌卡片 → 品类（变频器/PLC）→ 型号列表 → 说明书详情。

工控资料链路单独两张表（种子在 `sql/material.sql`）：`material_category` 资料分类（图标/主色/排序/上下架）/
`material_doc` 分类下的文件夹分组与文档；`doc_type` 为 `folder` 时只填分组名，`doc` 填标题、摘要、正文或附件外链；
链路为 分类图标网格 → 文件夹/文档列表 → 文档详情。收藏类型复用 `doc`，后台校验同时覆盖电工资料与工控资料两张表。

`electric_category` 的 `zone` 决定它出现在首页哪个区域：`1` 顶部彩卡、`2` 中部白卡、`0` 下方图标网格；
`link` 非空表示点这个分类直接跳小程序页面（如计算器、接线图），为空则进该分类的内容列表。

两处必要的扩展（原方案里没写，但少了会出问题，已在 init.sql 落地）：

1. `user_ledger` 增加 `update_time`：修改工单时要有更新时间。
2. `user_collect` 加唯一索引 `(openid, type, target_id)`：防止同一内容重复收藏。

## 四、页面清单（22 页）

| Tabbar | 子页面 |
|---|---|
| 首页 index：「电工工具箱」布局——顶部三张彩色卡片、公告横幅、中部白卡区、分类网格（后端 11 个分类 + 故障码/台账/资料/收藏 4 个固定入口） | 计算器列表 / 计算器详情（一个页面驱动 10 个计算器） |
| 工控 gongkong：品牌卡片网格（品牌标 + 厂家名）+ 下方「工控资料」分类图标网格 | 品牌品类选择（变频器/PLC）/ 型号列表 / 说明书详情；资料分类下文件夹/文档列表 / 文档详情（收藏、反馈、下载/复制） |
| 电工 diangong：资料库（分类 + 搜索 + 触底加载） | 资料列表 / 资料详情（富文本 + 收藏） |
| 我的 mine：登录态、三类统计、7 项功能入口 | 维保台账 / 工单新增编辑 / 我的收藏 / 计算记录 / 反馈 / 关于 / 免责声明 |

分类网格点进去的两个页面：`pages/electric/list`（该分类下的图文列表，分页 + 下拉刷新）、
`pages/electric/detail`（正文详情，支持一键复制）。

首页分区规则：`zone=1` 的三张卡片放在最上面（电工计算器 / 常用标准查询 / 引脚定义资料），
`zone=2` 的三张放在中部白卡（模拟接线 / 电气部件图册 / 测量工具仪器），`zone=0` 的进下方网格。
这五个区块的内容和顺序都可以在管理后台「电工」菜单里改。

## 五、10 个计算器（全部本地运算，断网可用）

三相电工计算、线缆压降、空开选型、电阻色环、贴片电阻代码、LED 限流电阻、POE 供电、
4-20mA 模拟量换算、CRC16（Modbus RTU）、进制转换。

公式实现集中在 `client/src/utils/calculators.js`，页面只是一个配置驱动的表单渲染器，
以后加计算器只需在数组里加一项。

## 六、验证记录（本机已跑通真实数据库）

环境：MySQL 8.0.29 安装在 `E:\mysql8`，Windows 服务名 `MySQL80`（开机自启），
账号密码写在 `server/.env` 的 `DB_*` 里（不提交到仓库），`gongkong` 库 10 张表与种子数据已导入，中文无乱码。

已实际执行并通过：

- 后端 `npm start` 启动并连上 MySQL；`/api/health`、`/api/config/all`、`/api/fault/list` 正常返回真实数据。
- **全接口冒烟测试 `node scripts/smoke.js`：23 项全部通过、0 失败**——登录、配置、故障码（品牌/列表/搜索/详情）、
  资料（分类/列表/详情）、**电工工具箱（分类分区、条目列表、条目详情）**、计算记录增删查、收藏切换、
  工单增改查删、CSV 导出下载、反馈、未登录拦截、管理员登录并读取电工分类。
- 管理员登录实测通过：`admin/admin123` 能登录并访问 `/api/admin/stats`；错误密码返回「账号或密码错误」；
  未带令牌访问管理接口返回 401。
- 前端 `npm run build:mp-weixin` 编译通过（`DONE Build complete`），产物 129 个文件，
  22 个页面、tabbar 8 张图标齐全；首页与电工分类两页均已打进产物。
- 管理后台 `npm run build` 编译通过（13 个静态文件），登录/布局/仪表盘/8 个管理页全部打包成功，
  新增的「电工」页单独产出 `Electric-*.js`（10.5KB）与 `Electric-*.css`。
- `init.sql` 用 MySQL 方言解析器逐条校验：8 张建表 + 4 条种子 INSERT 全部通过，
  INSERT 的列数与值数一致。
- 计算器公式自测 13 项全通过（`client/tools/self-test.mjs`）：三相 29.79A、压降 9.47V/2.49%、
  C50 选型、色环 1kΩ、贴片 103=10kΩ、LED 500Ω、12mA=50%、CRC16=C5 CD、255=0xFF、POE 123.2W。

还没跑到的：

- 微信开发者工具里的真机/模拟器运行：需要你安装微信开发者工具；登录换真实 openid 需要填 `WX_APPID` / `WX_SECRET`。

## 七、下一步

本机后端 + 数据库已就绪。剩余：安装微信开发者工具导入小程序包联调；
资料图片上传接口（富文本配图）；正式部署到云服务器（PM2 + Nginx + HTTPS），然后提交审核。
阶段 4 的免责声明已完成（独立页面 + 首页/我的/详情页提示）。

## 八、常见问题

| 现象 | 原因与处理 |
|---|---|
| 小程序里请求全部失败 | 开发者工具没勾「不校验合法域名」；或 `BASE_URL` 写错 |
| 返回「连不上 MySQL」 | MySQL 没启动，或 `.env` 里账号密码不对 |
| 返回「数据表不存在」 | 没执行 `sql/init.sql` |
| CSV 导出的链接打不开 | `PUBLIC_BASE_URL` 没配，服务用了 127.0.0.1；上线后改成域名即可 |
| 真机登录失败 | 没配 `WX_APPID/WX_SECRET`，此时只能用开发模式的虚拟 openid（每台设备固定） |

正式上线前必须处理：小程序后台配置 `request` 合法域名（必须 HTTPS）、
类目选「工具」，`manifest.json` 与 `project.config.json` 里的 appid 换成自己的。

## 九、本机环境与桌面快捷方式

### 本机环境现状

| 组件 | 位置 | 说明 |
|---|---|---|
| Node.js 22.23.2 | `D:\nodejs` | 2026-11 正式安装，已写入系统 PATH |
| MySQL 8.0.29 | `E:\mysql8` | Windows 服务 `MySQL80`，开机自启，账号见 `server/.env` |
| 微信开发者工具 | `D:\Program Files (x86)\Tencent\微信web开发者工具` | 用它的 `cli.bat` 打开项目 |

> 换电脑或重装系统后，装好 Node.js 18+ 与 MySQL 8 即可，代码不需要动。

### 桌面快捷方式

启动脚本放在 `E:\工控助手\tools\`，桌面上有 5 个快捷方式：

| 快捷方式 | 作用 |
|---|---|
| 工控助手-一键启动全部 | 起 MySQL + 后端(3000) + 管理后台(5173)，最后自动打开后台页面 |
| 工控助手-启动后端 | 只起后端，健康检查通过后提示 |
| 工控助手-启动管理后台 | 只起后台，起完自动打开 `http://localhost:5173` |
| 工控助手-打开小程序 | 调用开发者工具 `cli.bat` 打开 `client/dist/build/mp-weixin` |
| 工控助手-停止全部服务 | 停掉 3000 与 5173 上的进程（不动 MySQL 服务） |

脚本特性：

- 服务已在跑就不重复启动，先探测端口；
- 起完轮询端口，确认就绪才报成功，不是"进程起了就算成功"；
- 找不到 node 会红字说明原因并停留窗口，不会双击后一闪就没；
- 设 `GONGKONG_NO_PAUSE=1` 可跳过结尾的等待（做计划任务或自动化时用）。

改端口、改路径只需改 `tools\*.ps1`，不用重新做快捷方式。
