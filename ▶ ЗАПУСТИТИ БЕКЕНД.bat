@echo off
title FitClub — Backend (API :5000)
color 0A
echo.
echo  ===================================
echo   FitClub Backend — API Server
echo   http://localhost:5000
echo  ===================================
echo.
cd /d "%~dp0backend"
node server.js
pause
