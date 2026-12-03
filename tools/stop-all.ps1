# 停止全部开发服务：后端(3000) + 管理后台(5173) + H5手机端(5180)
# MySQL 服务不停（它是开机自启的常驻服务，需要单独停就用 Stop-Service MySQL80）

. (Join-Path $PSScriptRoot '_common.ps1')

Write-Host ''
Write-Host '========== 工控助手 · 停止全部服务 ==========' -ForegroundColor Cyan
Write-Host ''

$stopped = 0

foreach ($port in @(3000, 5173, 5180)) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $conns) {
    Write-Host ('端口 ' + $port + ' 没有服务在运行') -ForegroundColor DarkGray
    continue
  }

  $procIds = $conns | Select-Object -ExpandProperty OwningProcess -Unique
  foreach ($procId in $procIds) {
    if (-not $procId -or $procId -eq 0) { continue }
    try {
      $procInfo = Get-Process -Id $procId -ErrorAction SilentlyContinue
      $name = 'unknown'
      if ($procInfo) { $name = $procInfo.ProcessName }
      Stop-Process -Id $procId -Force -ErrorAction Stop
      Write-Ok ('已停止端口 ' + $port + ' 上的进程：' + $name + ' (PID ' + $procId + ')')
      $stopped = $stopped + 1
    } catch {
      Write-Bad ('停止 PID ' + $procId + ' 失败：' + $_.Exception.Message)
    }
  }
}

Start-Sleep -Seconds 1

Write-Host ''
Write-Host '========== 当前状态 ==========' -ForegroundColor Cyan
foreach ($port in @(3000, 5173, 5180)) {
  if (Test-PortListening $port) {
    Write-Bad ('端口 ' + $port + ' 仍在监听')
  } else {
    Write-Ok ('端口 ' + $port + ' 已释放')
  }
}

$svc = Get-Service -Name 'MySQL80' -ErrorAction SilentlyContinue
if ($svc) {
  Write-Host ('MySQL80       ' + $svc.Status + '（数据库服务未改动）') -ForegroundColor DarkGray
}

Write-Host ''
Wait-ExitIfNeeded '按回车键关闭'
