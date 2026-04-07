@echo off
chcp 65001 >nul
title ClientFlow AI 法律事務所 ERP 系統

echo.
echo  ╔═══════════════════════════════════════════════════╗
echo  ║         ClientFlow AI 法律事務所 ERP 系統         ║
echo  ║         普立邦國際法律事務所 管理平台              ║
echo  ╚═══════════════════════════════════════════════════╝
echo.

:: 切換到專案目錄
cd /d "%~dp0"

:: 檢查 Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  ❌ 找不到 Node.js，請先安裝 Node.js
    pause
    exit /b 1
)

echo  [1/3] 🔨 打包前端...
call npm run build >nul 2>&1
echo  ✅ 前端打包完成

echo  [2/3] ☁️  執行資料庫備份...
node server/backup.js
echo  ✅ 備份完成

echo  [3/3] 🚀 啟動伺服器...
echo.
echo  ════════════════════════════════════════════════
echo  系統啟動中... 請勿關閉此視窗！
echo  律師們可透過瀏覽器連線使用系統
echo  ════════════════════════════════════════════════
echo.

:: 在背景啟動備份排程
start /b node server/backup.js --schedule >nul 2>&1

:: 啟動主伺服器（前台運行）
node server/index.js

pause
