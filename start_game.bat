@echo off
chcp 65001 >nul
title MR BEAST: БОСС-РАШ
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js не найден — открываю игру без сервера.
  echo   Интернет для игры не нужен, запускаю index.html напрямую.
  echo.
  start "" "%~dp0index.html"
  exit /b 0
)

echo Запускаю MR BEAST: БОСС-РАШ...
node server.js

echo.
echo Сервер остановлен.
pause
