@echo off
chcp 65001 >nul
title MR BEAST — публичный мультиплеер (туннель)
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

set "CF=cloudflared"
where cloudflared >nul 2>nul
if not errorlevel 1 goto have_cf
if exist "%~dp0tools\cloudflared.exe" (
  set "CF=%~dp0tools\cloudflared.exe"
  goto have_cf
)
echo.
echo   cloudflared не найден.
echo   Скачай cloudflared.exe:
echo   https://github.com/cloudflare/cloudflared/releases
echo   Положи в папку tools или добавь в PATH.
echo.
echo   Без туннеля запускай start_multiplayer.bat (игра по Wi-Fi).
echo.
pause
exit /b 1

:have_cf

echo.
echo   Запускаю сервер на порту 8099 и туннель Cloudflare.
echo   Через несколько секунд появится ссылка https://...trycloudflare.com
echo   Открой её — экран мультиплеера включится сам.
echo   Ссылку можно отправить друзьям: работает без проброса портов.
echo.

start "MR BEAST 8099" cmd /c "set LAN=0 && set PORT=8099 && node server.js"
timeout /t 2 >nul
"%CF%" tunnel --url http://127.0.0.1:8099

echo.
echo Туннель остановлен.
pause
