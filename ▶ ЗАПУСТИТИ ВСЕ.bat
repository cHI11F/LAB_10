@echo off
title FitClub — Launcher
color 0E
echo.
echo  ====================================
echo   FitClub — Запуск всього проекту
echo  ====================================
echo.
echo  [1/2] Запускаю Backend (API :5000)...
start "FitClub Backend" cmd /k "cd /d "%~dp0backend" && color 0A && node server.js"

timeout /t 2 /nobreak >nul

echo  [2/2] Запускаю Frontend (:5173)...
start "FitClub Frontend" cmd /k "cd /d "%~dp0frontend" && color 0B && npm run dev"

timeout /t 4 /nobreak >nul

echo.
echo  ====================================
echo   Сайт: http://localhost:5173
echo  ====================================
echo.
echo  Акаунти для входу:
echo    Адмін:   admin@fitclub.com   / admin123
echo    Тренер:  ivan@fitclub.com    / trainer123
echo    Клієнт:  client@fitclub.com  / client123
echo.
echo  Не закривай ці вікна поки працюєш!
echo.
start "" "http://localhost:5173"
pause
