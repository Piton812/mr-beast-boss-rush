@echo off
chcp 65001 >nul
title Разрешить порт 8091 в Windows Firewall
cd /d "%~dp0"

net session >nul 2>&1
if errorlevel 1 (
  echo.
  echo   Нужны права администратора.
  echo   Нажмите ПРАВОЙ кнопкой по open_firewall.bat
  echo   и выберите "Запуск от имени администратора".
  echo.
  pause
  exit /b 1
)

echo Разрешаю входящий TCP-порт 8091 (частные и публичные сети)...
netsh advfirewall firewall delete rule name="MR BEAST 8091" >nul 2>&1
netsh advfirewall firewall add rule name="MR BEAST 8091" dir=in action=allow protocol=TCP localport=8091 profile=private,public >nul
if errorlevel 1 (
  echo.
  echo   Не удалось добавить правило. Проверьте права администратора.
) else (
  echo.
  echo   Готово: порт 8091 открыт.
  echo   Теперь откройте на телефоне http://IP-компьютера:8091/
  echo   Если Wi-Fi помечен как "Общедоступная сеть", смените на "Частная":
  echo   Параметры - Сеть и Интернет - Wi-Fi - свойства сети.
)
echo.
pause