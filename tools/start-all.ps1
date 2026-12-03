# 一键启动：MySQL + 后端(3000) + 管理后台(5173)
# 用法：双击「工控助手-一键启动全部」快捷方式

Write-Host ''
Write-Host '========== 工控助手 · 一键启动全部服务 ==========' -ForegroundColor Cyan
Write-Host ''

$here = $PSScriptRoot

# 依次调用两个单独脚本；Start-Process 让它们各自独立跑，互不阻塞
# 但为了让输出顺序清楚，这里直接以子进程方式调用并等待
$backendScript = Join-Path $here 'start-backend.ps1'
$adminScript = Join-Path $here 'start-admin.ps1'

$shell = 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'

Write-Host '--- 第 1 步：后端 ---' -ForegroundColor Cyan
# 单独脚本结尾有 Read-Host 等待，用 -NonInteractive 会在 Read-Host 处失败，
# 所以这里用 dot-source 的方式复刻关键步骤，而不是直接调用带 Read-Host 的脚本。
. (Join-Path $here '_common.ps1')

# ===== 后端 =====
$mysqlOk = Ensure-MySql
if (-not $mysqlOk) {
  Write-WarnTip '数据库没起来，后端查库接口会报错，但仍会启动。'
}

$node = Resolve-NodePath
if (-not $node) {
  Write-Bad '没有找到 node.exe，全部服务无法启动。'
  Write-Host '处理办法：安装 Node.js 18 以上版本后重试。' -ForegroundColor Yellow
  Wait-ExitIfNeeded '按回车键关闭'
  exit 1
}
Write-Info ('使用 node：' + $node)

# 后端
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

Write-Host ''
Write-Host '--- 第 2 步：管理后台 ---' -ForegroundColor Cyan

$adminDir = Join-Path $ProjectRoot 'admin'
$viteJs = Join-Path $adminDir 'node_modules\vite\bin\vite.js'

if (Test-PortListening 5173) {
  Write-Ok '管理后台已在运行，跳过启动。'
} elseif (-not (Test-Path -LiteralPath $viteJs)) {
  Write-Bad '管理后台依赖未安装（找不到 vite），请先 cd E:\工控助手\admin 执行 npm install。'
} else {
  Start-Process -FilePath $node -ArgumentList $viteJs -WorkingDirectory $adminDir
  if (Wait-Port 5173 30) {
    Write-Ok '管理后台已启动：http://localhost:5173'
  } else {
    Write-Bad '管理后台 30 秒内没起来，请看弹出的 Vite 窗口。'
  }
}

# ===== 汇总 =====
Write-Host ''
Write-Host '========== 启动结果 ==========' -ForegroundColor Cyan

# MySQL
$svc = Get-Service -Name 'MySQL80' -ErrorAction SilentlyContinue
if ($svc -and $svc.Status -eq 'Running') { Write-Ok 'MySQL80      运行中' } else { Write-Bad 'MySQL80      未运行' }

# 后端
if (Test-PortListening 3000) {
  try {
    $h = Invoke-RestMethod 'http://127.0.0.1:3000/api/health' -TimeoutSec 5
    Write-Ok  '后端         运行中  http://127.0.0.1:3000'
  } catch {
    Write-WarnTip '后端         端口在监听，接口无响应'
  }
} else {
  Write-Bad '后端         未运行'
}

# 管理后台
if (Test-PortListening 5173) {
  Write-Ok '管理后台     运行中  http://localhost:5173'
} else {
  Write-Bad '管理后台     未运行'
}

Write-Host ''
Write-Host '登录账号：admin    密码：admin123（上线前务必改掉）' -ForegroundColor Yellow
Write-Host '小程序：双击「工控助手-打开小程序」用开发者工具打开' -ForegroundColor DarkGray
Write-Host '停止全部：双击「工控助手-停止全部服务」' -ForegroundColor DarkGray

# 后端起好了就把浏览器打开到管理后台
if (Test-PortListening 5173) { Start-Process 'http://localhost:5173' }

Write-Host ''
Write-Host '--- 第 3 步：手机端 H5（uni-app） ---' -ForegroundColor Cyan

# 3.1 已在跑 dev:h5 就跳过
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
  # 等 5180 端口起来（最多 60 秒）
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

# 3.2 打印手机访问地址
Write-Host ''
Write-Host '手机端访问（手机连同一 WiFi）：' -ForegroundColor Green
$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notmatch '^127\.' -and $_.IPAddress -notmatch '^169\.254\.' -and $_.PrefixOrigin -ne 'WellKnown' }
foreach ($ip in $ips) {
  Write-Host ('   http://' + $ip.IPAddress + ':5180') -ForegroundColor Green
}
Write-Host ''

# 电脑端直接打开 H5
if (Test-PortListening 5180) { Start-Process 'http://localhost:5180' }

Write-Host ''
Wait-ExitIfNeeded '按回车键关闭本窗口（后端、后台、H5 编译窗口不受影响）'
