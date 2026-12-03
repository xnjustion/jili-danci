# 后台管理系统（Vue3 + Vite + Element Plus）

独立于小程序的 Web 管理端，用来维护故障码、电工资料、**电工工具箱首页**、系统配置，并查看用户反馈、工单和计算记录。

## 一、命令

```bash
npm install
npm run dev      # 本地开发：http://localhost:5173 ，/api 已代理到 127.0.0.1:3000
npm run build    # 产物在 dist/，纯静态文件
npm run preview  # 本地预览构建产物
```

## 二、页面与能力

| 页面 | 能力 |
|---|---|
| 登录 | 管理员账号密码登录，令牌存 localStorage |
| 仪表盘 | 7 类数据总量 + 最近 7 天新增工单 |
| 故障码管理 | 关键词/品牌/类型筛选，新增、编辑、删除（删除同步清理用户收藏） |
| 资料管理 | 分类/关键词筛选，新增、编辑（编辑时自动拉取正文）、删除 |
| **电工** | 左边管分类（首页网格卡片）、右边管该分类下的图文内容。分类可改名称/副标题/图标字/主色/跳转路径/展示区/排序/上下架；删除分类会连带清理它下面的内容，操作前有二次确认 |
| 系统配置 | 配置项增删改，保存后小程序重新进入即生效 |
| 用户反馈 | 全量查看、删除 |
| 工单台账 | 全用户工单只读查看 |
| 计算记录 | 全用户计算器记录只读查看 |

右上角下拉菜单可修改密码、退出登录。

## 三、目录约定

```
src/api/index.js        全部接口声明
src/utils/request.js    axios 封装：自动带 x-token、401 自动跳登录
src/router/index.js     路由与登录守卫（hash 模式，方便静态托管）
src/views/              Login、Layout、Dashboard、Fault、Doc、Electric、Config、Feedback、Ledger、History
src/styles/index.scss   全局样式
```

## 四、部署（Nginx 静态托管）

把 `dist/` 里的文件上传到服务器，例如 `/www/wwwroot/gongkong-admin`，Nginx 这样配置：

```nginx
server {
    listen 80;
    server_name admin.example.com;     # 管理后台建议单独域名，或用子路径

    root /www/wwwroot/gongkong-admin;
    index index.html;

    # hash 路由下不需要 rewrite；若改成 history 模式则需要下面这行
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 接口反代到后端
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

管理后台不要暴露给公网随便访问，建议：单独域名 + 只在你常用 IP 放行，或加 Nginx 基础认证。

## 五、安全注意

- 初始账号 `admin / admin123`，**首次登录立刻改密码**。
- 管理员令牌与小程序用户令牌通过 `admin:` 前缀区分，普通用户令牌无法访问任何 `/api/admin` 接口。
