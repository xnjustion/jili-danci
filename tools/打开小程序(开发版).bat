@echo off
chcp 936 >nul
setlocal

set "DEV=E:\工控助手\client\dist\dev\mp-weixin"
set "CLI=D:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat"

echo ============================================
echo   打开小程序（开发版 / 自动刷新）
echo ============================================
echo.

if not exist "%DEV%\app.json" (
  echo [错误] 开发版产物不存在：%DEV%
  echo 先在 client 目录执行：npm run dev:mp-weixin
  pause
  exit /b 1
)

if not exist "%CLI%" (
  echo [错误] 找不到微信开发者工具的 cli.bat
  pause
  exit /b 1
)

echo 正在打开项目...
call "%CLI%" open --project "%DEV%" --disable-gpu

echo.
echo 项目目录：%DEV%
echo 修改代码后会自动重新编译并热更新，不用重开工具。
echo.
pause