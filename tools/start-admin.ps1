# 启动管理后台（Vite + Element Plus），监听 5173，并自动打开浏览器
# 用法：双击「工控助手-启动管理后台」快捷方式

. (Join-Path $PSScriptRoot '_common.ps1')

Write-Host ''
Write-Host '========== 工控助手 · 启动管理后台 ==========' -ForegroundColor Cyan
Write-Host ''

$adminDir = Join-Path $ProjectRoot 'admin'
$viteJs = Join-Path $adminDir 'node_modules\vite\bin\vite.js'

# 1. 已在运行
if (Test-PortListening 5173) {
  Write-Ok '管理后台已经在运行（端口 5173 已监听），直接打开浏览器。'
  Start-Process 'http://localhost:5173'
  Write-Host ''
  Wait-ExitIfNeeded '按回车键关闭'
  exit 0
}

# 2. 依赖检查
if (-not (Test-Path -LiteralPath $viteJs)) {
  Stop-WithMessage @'
管理后台依赖没有安装，找不到 vite。

处理办法：打开 PowerShell，执行
  cd E:\工控助手\admin
  npm install
装完再双击本快捷方式。
'@
}

# 3. node
$node = Resolve-NodePath
if (-not $node) {
  Stop-WithMessage '没有找到 node.exe，管理后台无法启动。请安装 Node.js 18 以上版本后重试。'
}
Write-Info ('使用 node：' + $node)

# 4. 后端提醒（后台的 /api 是靠 vite 代理转给 3000 的）
if (Test-PortListening 3000) {
  Write-Ok '后端在运行，管理后台的数据接口可用。'
} else {
  Write-WarnTip '后端这时候没在运行，登录会失败。建议先双击「工控助手-启动后端」，或直接用「一键启动全部」。'
}

# 5. 启动
Write-Info '正在启动管理后台（会弹出一个新的 Vite 窗口）...'
Start-Process -FilePath $node -ArgumentList $viteJs -WorkingDirectory $adminDir

# 6. 等端口 + 打开浏览器
if (Wait-Port 5173 30) {
  Write-Ok '管理后台已启动：http://localhost:5173'
  Write-WarnTip '注意要用 localhost 访问，这个服务只绑了 IPv6，用 127.0.0.1 会连不上。'
  Write-Host ''
  Write-Host '登录账号：admin    密码：admin123（上线前务必改掉）' -ForegroundColor Yellow
  Start-Sleep -Seconds 1
  Start-Process 'http://localhost:5173'
} else {
  Write-Bad '等待 30 秒端口 5173 仍未监听，请看弹出的 Vite 窗口报错。'
}

Write-Host ''
Wait-ExitIfNeeded '按回车键关闭本窗口（Vite 服务窗口不受影响）'
