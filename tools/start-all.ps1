# 一键启动：MySQL + 后端(3000) + H5 开发服务(5180)
# 用法：双击桌面「叽里单词-一键启动」快捷方式，或右键用 PowerShell 运行

Write-Host ''
Write-Host '========== 叽里单词 · 一键启动 ==========' -ForegroundColor Cyan
Write-Host ''

$here = $PSScriptRoot
. (Join-Path $here '_common.ps1')

# ===== 第 1 步：数据库 =====
Write-Host '--- 第 1 步：MySQL ---' -ForegroundColor Cyan
$mysqlOk = Ensure-MySql
if (-not $mysqlOk) {
  Write-WarnTip '数据库没起来，需要登录/同步进度的接口会报错，前端其他功能仍可用。'
}

# ===== 第 2 步：后端 =====
Write-Host ''
Write-Host '--- 第 2 步：后端 ---' -ForegroundColor Cyan

$node = Resolve-NodePath
if (-not $node) {
  Write-Bad '没有找到 node.exe，后端无法启动。'
  Write-Host '处理办法：安装 Node.js 18 以上版本后重试。' -ForegroundColor Yellow
  Wait-ExitIfNeeded '按回车键关闭'
  exit 1
}
Write-Info ('使用 node：' + $node)

if (Test-PortListening 3000) {
  Write-Ok '后端已在运行，跳过启动。'
} else {
  $appJs = Join-Path $ProjectRoot 'server\app.js'
  if (-not (Test-Path -LiteralPath $appJs)) {
    Write-Bad ('找不到后端入口：' + $appJs)
  } else {
    Start-Process -FilePath $node -ArgumentList 'app.js' -WorkingDirectory (Join-Path $ProjectRoot 'server')
    if (Wait-Port 3000 40) {
      Write-Ok '后端已启动：http://127.0.0.1:3000'
    } else {
      Write-Bad '后端 40 秒内没起来，请看弹出的 Node 窗口。'
    }
  }
}

# ===== 第 3 步：H5 开发服务 =====
Write-Host ''
Write-Host '--- 第 3 步：H5 开发服务 ---' -ForegroundColor Cyan

$clientDir = Join-Path $ProjectRoot 'client'
$h5Running = Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'vite' -and $_.CommandLine -match 'client' }
if ($h5Running) {
  Write-Ok 'H5 dev server 已在运行，跳过。'
} else {
  $npmCmd = Join-Path (Split-Path -Parent $node) 'npm.cmd'
  if (-not (Test-Path -LiteralPath $npmCmd)) { $npmCmd = 'npm.cmd' }
  Start-Process -FilePath $npmCmd `
    -ArgumentList 'run','dev:h5' `
    -WorkingDirectory $clientDir -WindowStyle Minimized
  $dl = (Get-Date).AddSeconds(60)
  while ((Get-Date) -lt $dl) {
    if (Test-PortListening 5180) { break }
    Start-Sleep -Seconds 1
  }
  if (Test-PortListening 5180) {
    Write-Ok 'H5 dev server 已启动：http://localhost:5180'
  } else {
    Write-WarnTip 'H5 60 秒内没起来，请看最小化的编译窗口。'
  }
}

# ===== 汇总 =====
Write-Host ''
Write-Host '========== 启动结果 ==========' -ForegroundColor Cyan

$svc = Get-Service -Name 'MySQL80' -ErrorAction SilentlyContinue
if ($svc -and $svc.Status -eq 'Running') { Write-Ok 'MySQL80      运行中' } else { Write-Bad 'MySQL80      未运行' }

if (Test-PortListening 3000) {
  try {
    Invoke-RestMethod 'http://127.0.0.1:3000/api/health' -TimeoutSec 5 | Out-Null
    Write-Ok '后端         运行中  http://127.0.0.1:3000'
  } catch {
    Write-WarnTip '后端         端口在监听，接口无响应'
  }
} else {
  Write-Bad '后端         未运行'
}

if (Test-PortListening 5180) { Write-Ok 'H5           运行中  http://localhost:5180' } else { Write-Bad 'H5           未运行' }

Write-Host ''
Write-Host '小程序：双击「叽里单词-打开小程序」用微信开发者工具打开' -ForegroundColor DarkGray
Write-Host '停止全部：双击「叽里单词-停止服务」' -ForegroundColor DarkGray
Write-Host ''

# 手机端访问地址（同一 WiFi 下用手机打开）
Write-Host '手机端访问（手机与电脑连同一 WiFi）：' -ForegroundColor Green
$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notmatch '^127\.' -and $_.IPAddress -notmatch '^169\.254\.' -and $_.PrefixOrigin -ne 'WellKnown' }
foreach ($ip in $ips) {
  Write-Host ('   http://' + $ip.IPAddress + ':5180') -ForegroundColor Green
}
Write-Host ''

if (Test-PortListening 5180) { Start-Process 'http://localhost:5180' }

Write-Host ''
Wait-ExitIfNeeded '按回车键关闭本窗口（后端与 H5 编译窗口不受影响）'