@echo off
cd /d "%~dp0"
chcp 65001 >nul
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.13+ from https://nodejs.org/ and reopen START.cmd
  pause
  exit /b 1
)
node server.mjs
pause
