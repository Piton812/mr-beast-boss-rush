@echo off
chcp 65001 >nul
title MR BEAST: БОСС-РАШ — LAN для телефона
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

echo.
echo   Запускаю сервер для телефона.
echo   Телефон и компьютер должны быть в ОДНОЙ Wi-Fi сети.
echo   Ссылку вида http://192.168.x.x:8091/ смотрите ниже.
echo.

node server.js

echo.
echo Сервер остановлен.
pause