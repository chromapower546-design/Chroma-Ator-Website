@echo off
title Chroma-Ator Website Server
cd /d "%~dp0"
echo ===================================================
echo   Starting Chroma-Ator Corporate Website
echo   http://localhost:5000
echo ===================================================
timeout /t 2 /nobreak >nul
start "" "http://localhost:5000"
node server.js
pause
