# 启动脚本（桌面快捷方式对应的实现）

桌面上 5 个「工控助手-*」快捷方式都指向本目录的脚本，用的是系统自带的
`C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe`，参数为
`-ExecutionPolicy Bypass -NoProfile -File "<脚本绝对路径>"`。

## 文件

| 文件 | 说明 |
|---|---|
| `_common.ps1` | 公共函数：node 路径解析、端口探测、MySQL 服务检查、错误停留 |
| `start-backend.ps1` | 启动后端 Express（3000） |
| `start-admin.ps1` | 启动管理后台 Vite（5173），起完开浏览器 |
| `start-all.ps1` | 一键启动 MySQL + 后端 + 后台，并输出汇总结果 |
| `open-miniprogram.ps1` | 用微信开发者工具 `cli.bat` 打开小程序构建目录 |
| `stop-all.ps1` | 停止 3000 与 5173 上的进程（不动 MySQL 服务） |

## 设计要点

1. **node 不硬写路径**：`Resolve-NodePath` 依次尝试
   系统 PATH 中真实安装的 node → `D:\nodejs\node.exe` → `Program Files\nodejs` →
   Doubao 沙箱运行时目录（兜底）。这台机器上没有全局 node 时也能跑，装了正式版后自动切换。
2. **端口探测幂等**：已在监听就跳过启动，避免重复起进程、端口冲突。
3. **就绪判定靠端口轮询**，不看进程是否返回，避免"起了但没监听"的假成功。
4. **失败必留窗口**：`Stop-WithMessage` 会红字打印原因并 `Read-Host` 停留。
5. **可无人值守**：设 `GONGKONG_NO_PAUSE=1` 环境变量即跳过结尾等待。

## 注意

- 脚本是 UTF-8 **带 BOM** 保存的。Windows PowerShell 5.1 读无 BOM 的 UTF-8
  会把中文变成乱码，改完记得保持 BOM。
- 管理后台的 Vite 默认只绑 IPv6，访问要用 `http://localhost:5173`，
  用 `http://127.0.0.1:5173` 会连不上。
- 「打开小程序」依赖开发者工具开启了「设置 → 安全设置 → 服务端口」，
  否则 `cli.bat` 调用会失败，此时手动用「导入项目」也行。
