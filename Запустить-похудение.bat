@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Дневник калорий — сервер приложения
echo.
echo   Дневник калорий запускается...
echo   Компьютер:  http://localhost:8093
echo.
echo   Чтобы открыть на телефоне, подключи его к той же Wi-Fi
echo   и зайди по адресу, который появится ниже (строка http://192.168...).
echo.
echo   Закрой это окно, чтобы остановить приложение.
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8093"
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8093
) else (
  py -m http.server 8093
)
pause
