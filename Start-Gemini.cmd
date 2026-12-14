@echo off
setlocal
cd /d "%~dp0"
echo Use only an unbilled Google AI Studio project. Your key lasts until you close this server.
powershell.exe -NoProfile -Command "$k=Read-Host 'Paste Gemini key' -AsSecureString; if (!$k.Length) {exit 1}; $env:GEMINI_API_KEY=[System.Net.NetworkCredential]::new('', $k).Password; node.exe launch.mjs"
if errorlevel 1 pause
