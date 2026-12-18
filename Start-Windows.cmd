@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 LTS first & pause & exit /b 1)
if not exist node_modules\wrangler\bin\wrangler.js call npm ci
if errorlevel 1 goto fail
node setup-local.mjs
:fail
pause
