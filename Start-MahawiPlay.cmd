@echo off
setlocal
cd /d "%~dp0"
if not exist "server.mjs" (
  echo Please extract the entire ZIP and open Start-MahawiPlay.cmd inside it.
  pause
  exit /b 1
)
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 or later from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
node.exe launch.mjs
if errorlevel 1 pause
