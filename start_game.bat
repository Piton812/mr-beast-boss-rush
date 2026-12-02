@echo off
chcp 65001 >nul
title MR BEAST: БОСС-РАШ
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js не найден.
  echo   Установи бесплатно: https://nodejs.org  ^( LTS ^)
  echo.
  pause
  exit /b 1
)

echo Запускаю MR BEAST: БОСС-РАШ...
node server.js

echo.
echo Сервер остановлен.
pause
