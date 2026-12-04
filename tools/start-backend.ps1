# 启动小程序后端（Express + MySQL），监听 3000 端口
# 用法：双击「叽里单词-启动后端」快捷方式，或在此目录执行
#   powershell -ExecutionPolicy Bypass -NoProfile -File start-backend.ps1

. (Join-Path $PSScriptRoot '_common.ps1')

Write-Host ''
Write-Host '========== 叽里单词 · 启动后端 ==========' -ForegroundColor Cyan
Write-Host ''

# 1. 已在运行就不重复起
if (Test-PortListening 3000) {
  Write-Ok '后端已经在运行（端口 3000 已监听），不需要重复启动。'
  Write-Host ''
  Write-Host '健康检查：' -NoNewline
  try {
    $health = Invoke-RestMethod 'http://127.0.0.1:3000/api/health' -TimeoutSec 5
    Write-Host (' HTTP 正常，服务时间 ' + $health.data.time) -ForegroundColor Green
  } catch {
    Write-Host ' 端口在监听但接口无响应，建议先关掉旧窗口再启动。' -ForegroundColor Yellow
  }
  Write-Host ''
  Wait-ExitIfNeeded '按回车键关闭'
  exit 0
}

# 2. 数据库先就绪
$mysqlOk = Ensure-MySql
if (-not $mysqlOk) {
  Write-WarnTip '数据库没起来，后端仍会启动，但查库接口会返回错误提示。'
}

# 3. 解析 node
$node = Resolve-NodePath
if (-not $node) {
  Stop-WithMessage @'
没有找到 node.exe，后端无法启动。

可能原因：
  1. 这台机器没有全局安装 Node.js；
  2. 项目依赖的运行时目录被清理或移动了。

处理办法：安装 Node.js 18 以上版本（https://nodejs.org/zh-cn），装完再双击本快捷方式。
'@
}
Write-Info ('使用 node：' + $node)

# 4. 检查入口文件
$appJs = Join-Path $ProjectRoot 'server\app.js'
if (-not (Test-Path -LiteralPath $appJs)) {
  Stop-WithMessage ('找不到后端入口文件：' + $appJs)
}

# 5. 独立窗口启动，日志可见，Ctrl+C 可停
Write-Info '正在启动后端（会弹出一个新的 Node 窗口，日志在那边看）...'
Start-Process -FilePath $node -ArgumentList 'app.js' -WorkingDirectory (Join-Path $ProjectRoot 'server')

# 6. 等端口就绪
if (Wait-Port 3000 40) {
  Write-Ok '后端已启动：http://127.0.0.1:3000'
  try {
    $health = Invoke-RestMethod 'http://127.0.0.1:3000/api/health' -TimeoutSec 8
    Write-Ok ('健康检查通过，服务时间 ' + $health.data.time)
  } catch {
    Write-WarnTip '端口已监听，但健康检查未通过，请看 Node 窗口的报错。'
  }
  Write-Host ''
  Write-Host '提示：停止后端 = 在那个 Node 窗口按 Ctrl+C，或双击「叽里单词-停止全部服务」。' -ForegroundColor DarkGray
} else {
  Write-Bad '等待 40 秒后端仍未监听 3000 端口，请看弹出的 Node 窗口报了什么错。'
}

Write-Host ''
Wait-ExitIfNeeded '按回车键关闭本窗口（Node 服务窗口不受影响）'
