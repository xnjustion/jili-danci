# 用微信开发者工具打开小程序工程（构建产物目录）
# 用法：双击「工控助手-打开小程序」快捷方式
# 前提：开发者工具「设置 → 安全设置」里已开启「服务端口」

. (Join-Path $PSScriptRoot '_common.ps1')

Write-Host ''
Write-Host '========== 工控助手 · 打开小程序 ==========' -ForegroundColor Cyan
Write-Host ''

# 常见安装位置（本机在 Program Files (x86) 下）
$cliCandidates = @(
  'D:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat',
  (Join-Path ${env:ProgramFiles(x86)} 'Tencent\微信web开发者工具\cli.bat'),
  (Join-Path $env:ProgramFiles 'Tencent\微信web开发者工具\cli.bat'),
  (Join-Path $env:LOCALAPPDATA '微信web开发者工具\cli.bat')
)
$cli = $null
foreach ($c in $cliCandidates) {
  if ($c -and (Test-Path -LiteralPath $c)) { $cli = $c; break }
}

if (-not $cli) {
  Stop-WithMessage @'
没有找到微信开发者工具的 cli.bat。

处理办法：确认「微信开发者工具」已安装，然后手动打开它，
用「导入项目」选择目录：E:\工控助手\client\dist\build\mp-weixin
'@
}
Write-Info ('开发者工具：' + $cli)

# 优先用 dev/watch 模式产物（日常开发），没有再退到 build 产物
$devDir  = Join-Path $ProjectRoot 'client\dist\dev\mp-weixin'
$buildDir = Join-Path $ProjectRoot 'client\dist\build\mp-weixin'
$projDir = if (Test-Path -LiteralPath $devDir)  { $devDir }  else { $buildDir }
if (-not (Test-Path -LiteralPath $projDir)) {
  Stop-WithMessage @'
小程序构建产物不存在。

处理办法：在 E:\工控助手\client 下执行
  npm run dev:mp-weixin
生成后再双击本快捷方式。
'@
}
Write-Ok ('小程序目录：' + $projDir)

# 后端状态提醒
if (Test-PortListening 3000) {
  Write-Ok '后端在运行，小程序里的接口可用。'
} else {
  Write-WarnTip '后端没在运行，小程序页面会提示网络异常。建议先双击「工控助手-启动后端」。'
}

Write-Host ''
Write-Info '正在调用开发者工具打开项目...'
try {
  Start-Process -FilePath $cli -ArgumentList @('open', '--project', $projDir) -Wait
  Write-Ok '已发送打开指令。'
} catch {
  Write-Bad ('调用失败：' + $_.Exception.Message)
  Write-Host '如果提示服务端口未开启，请在开发者工具「设置 → 安全设置」里勾选「服务端口」。' -ForegroundColor Yellow
}

Write-Host ''
Write-Host '进开发者工具后记得：详情 → 本地设置 → 勾选「不校验合法域名」。' -ForegroundColor DarkGray
Write-Host ''
Wait-ExitIfNeeded '按回车键关闭本窗口'
