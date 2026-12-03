# 前端（UniApp Vue3 + uview-plus）

## 一、命令

```bash
npm install
npm run dev:mp-weixin     # 开发包：dist/dev/mp-weixin
npm run build:mp-weixin   # 正式包：dist/build/mp-weixin
npm run dev:h5            # 浏览器里看效果（h5 模式下 uni.login 拿不到 code，走调试兜底）
```

## 二、导入微信开发者工具

1. 打开微信开发者工具 → 导入项目 → 目录选 `client/dist/dev/mp-weixin`（或 `dist/build/mp-weixin`）。
2. AppID 填自己的小程序 appid（没有就选「测试号」）。
3. 详情 → 本地设置 → 勾选 **不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**。
4. 后端要在本机 `npm start` 跑着，`src/config.js` 的 `BASE_URL` 默认 `http://127.0.0.1:3000`。

> **重要：重新构建前先关掉开发者工具里打开的这个项目。**
> `vite build` 会先清空 `dist/build/mp-weixin` 再重新写入；如果工具正监听这个目录，
> 它会在清空的瞬间触发编译，读到残缺的产物，屏幕上就是「只有 tabbar、页面一片灰」。
> 已经出现这种白屏时：工具里「清缓存 → 全部清除」，再点「编译」即可恢复。


> 真机预览时手机访问不到 `127.0.0.1`，把 `BASE_URL` 改成电脑的局域网 IP（如 `http://192.168.1.8:3000`），
> 手机和电脑连同一个 WiFi，并在开发者工具里开启「真机调试」。

## 三、目录与约定

```
src/config.js                 BASE_URL、接口前缀、超时
src/utils/request.js          uni.request 封装：自动带 x-token、统一处理 code/401/网络异常
src/api/index.js              全部接口集中声明
src/store/user.js             Pinia：令牌、openid、系统配置；ensureLogin() 自动静默登录
src/utils/calculators.js      10 个计算器（字段配置 + compute 函数），纯本地运算
src/utils/wiring.js           电工模拟接线：3 分类 10 个电路，含示意图规格/元件/端子表/步骤，纯本地
src/components/               故障码列表、资料列表（被工控 tab、电工 tab 与独立页面复用）
src/pages/                    22 个页面（含 wiring 接线图 3 页、electric 电工分类 2 页），见 README
src/static/tabbar/            8 张图标（由 tools/gen-tabbar-icons.py 生成）
```

- 页面里只调 `api.xxx()`，不在页面写 URL。
- 所有需要登录的接口，进入页面先 `await user.ensureLogin()`，它内部会 `uni.login` 换令牌，失败会抛错。
- 计算器页面是「配置驱动」：`pages/calculator/detail.vue` 按 `fields` 渲染输入框/选择器，
  加新计算器只需在 `calculators.js` 的 `CALCULATORS` 数组里加一项，页面不用改。
- 接线图模块（`pages/wiring/`）：电工 tab 有入口，分类 → 电路列表 → 详情，
  详情用 Canvas 2D 按 `wiring.js` 里的 diagram 规格画示意图；加新电路只需在 `wiring.js` 加一项，纯本地、断网可用。
- 首页（`pages/index/index.vue`）是「电工工具箱」布局：顶部三张彩色卡片、公告横幅、中部白卡区、下方分类网格。
  分类数据来自 `/api/electric/categories`，按 `zone` 字段分到三个区域（1 彩卡 / 2 白卡 / 0 网格）；
  接口拿不到数据时用页面里的 `FALLBACK` 兜底，后端没起也不会白屏。
  网格末尾固定追加故障码、台账、资料、收藏四个入口，首页换布局后这些功能仍然进得去。

## 四、自测

```bash
node tools/self-test.mjs     # 计算器公式 13 项断言
python tools/gen-tabbar-icons.py   # 重新生成 tabbar 图标
```

## 五、上线前检查

- [ ] `src/manifest.json` 的 `mp-weixin.appid` 填自己的 appid
- [ ] `src/config.js` 的 `BASE_URL` 换成 `https://` 域名（已备案，并在小程序后台配好 request 合法域名）
- [ ] `pages.json` 里导航栏标题、tabbar 文案确认无误
- [ ] 类目选「工具」，功能页不涉及付费/高压/仿真，符合个人小程序审核要求
- [ ] 免责声明在「我的」「关于」里有入口，首页底部有提示

## 六、如何换成 HBuilderX 开发

本工程是 CLI 工程（package.json + vite.config.js）。若想用 HBuilderX：

1. HBuilderX 新建「uni-app 项目」选 Vue3。
2. 把 `src/` 整个目录覆盖过去，`package.json` 里的依赖（pinia、uview-plus）用 HBuilderX 的「工具 → 插件安装」或 `npm i` 装。
3. 其余命令与本文一致。
