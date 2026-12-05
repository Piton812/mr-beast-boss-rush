@echo off
chcp 65001 >nul
title MR BEAST: БОСС-РАШ — МУЛЬТИПЛЕЕР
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
echo   Запускаю сервер мультиплеера...
echo   Сейчас откроется http://127.0.0.1:8091/?mp=1
echo   Лобби работают, пока открыто это окно. Не закрывай его.
echo   Для друзей в той же Wi-Fi сети смотри LAN-ссылки ниже.
echo   Интернет не нужен: сервер локальный. Если браузер не открыл страницу,
echo   подожди 2 секунды и нажми F5.
echo   Если порт 8091 занят, сервер сам возьмёт 8092/8093 — точный адрес смотри ниже.
echo.

set MP_OPEN=1
node server.js

echo.
echo Сервер остановлен.
pause
