# 公共函数库：运行时解析、端口探测、服务检查
# 被 start-backend.ps1 / start-admin.ps1 / start-all.ps1 等脚本 dot-source 引用
# 兼容 Windows PowerShell 5.1（无 ?? / 三元运算符）

$ErrorActionPreference = 'Continue'

# 项目根目录：本文件位于 <项目根>\tools\
$ProjectRoot = Split-Path -Parent $PSScriptRoot

function Write-Info([string]$msg) { Write-Host $msg -ForegroundColor Cyan }
function Write-Ok([string]$msg) { Write-Host $msg -ForegroundColor Green }
function Write-WarnTip([string]$msg) { Write-Host $msg -ForegroundColor Yellow }
function Write-Bad([string]$msg) { Write-Host $msg -ForegroundColor Red }

# 致命错误：打印原因并停留，避免双击后窗口一闪而过
function Stop-WithMessage([string]$msg) {
  Write-Host ""
  Write-Bad $msg
  Write-Host ""
  if (-not $env:GONGKONG_NO_PAUSE) {
    Write-Host "窗口不会自动关闭，方便你看清原因。" -ForegroundColor DarkGray
    Read-Host "看完按回车键关闭"
  }
  exit 1
}

# 正常结束前的停留；设了 GONGKONG_NO_PAUSE 环境变量就跳过（供自动化/计划任务用）
function Wait-ExitIfNeeded([string]$message = '按回车键关闭') {
  Write-Host ''
  if (-not $env:GONGKONG_NO_PAUSE) { Read-Host $message }
}

# 解析 node.exe 路径
# 本机没有系统级 Node.js，实际可用的 node 在 Doubao 沙箱运行时目录，
# 必须动态扫描，不能硬写路径，否则运行时目录一变就失效。
function Resolve-NodePath {
  $cmd = Get-Command node -ErrorAction SilentlyContinue

  # 1) 系统 PATH 中真实安装的 node（排除沙箱路径）
  if ($cmd -and $cmd.Source -and $cmd.Source -notmatch 'sandbox_runtime') {
    if (Test-Path -LiteralPath $cmd.Source) { return $cmd.Source }
  }

  # 2) 常见安装位置（D:\nodejs 是本机 2026-11 正式安装的位置）
  $candidates = @(
    'D:\nodejs\node.exe',
    (Join-Path $env:ProgramFiles 'nodejs\node.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'nodejs\node.exe'),
    (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe')
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { return $c }
  }

  # 3) Doubao 沙箱运行时目录（本机实际可用的 node，取最新一份）
  $bases = Join-Path $env:LOCALAPPDATA 'Doubao\User Data\sandbox_runtime\bases'
  if (Test-Path -LiteralPath $bases) {
    $found = Get-ChildItem -LiteralPath $bases -Directory -ErrorAction SilentlyContinue | ForEach-Object {
      $exe = Join-Path $_.FullName 'node\node.exe'
      if (Test-Path -LiteralPath $exe) { Get-Item -LiteralPath $exe }
    } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($found) { return $found.FullName }
  }

  # 4) 兜底：当前会话 PATH 里能拿到的
  if ($cmd -and $cmd.Source -and (Test-Path -LiteralPath $cmd.Source)) { return $cmd.Source }

  return $null
}

# 端口是否已被监听（含 IPv6 绑定，如 vite 默认绑 ::1）
function Test-PortListening([int]$port) {
  $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if ($conn) { return $true }
  return $false
}

# 轮询端口直到就绪
function Wait-Port([int]$port, [int]$timeoutSec = 40) {
  $deadline = (Get-Date).AddSeconds($timeoutSec)
  while ((Get-Date) -lt $deadline) {
    if (Test-PortListening $port) { return $true }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

# 确保 MySQL80 服务在运行
function Ensure-MySql {
  $svc = Get-Service -Name 'MySQL80' -ErrorAction SilentlyContinue
  if (-not $svc) {
    Write-WarnTip '未找到 MySQL80 服务，数据库可能没装好'
    return $false
  }
  if ($svc.Status -ne 'Running') {
    Write-Info '正在启动 MySQL80 服务...'
    try {
      Start-Service -Name 'MySQL80' -ErrorAction Stop
      Start-Sleep -Seconds 2
    } catch {
      Write-Bad ('MySQL80 启动失败：' + $_.Exception.Message)
      return $false
    }
  }
  if ((Get-Service -Name 'MySQL80').Status -eq 'Running') {
    Write-Ok 'MySQL80 已在运行'
    return $true
  }
  return $false
}
