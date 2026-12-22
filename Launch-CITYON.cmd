@echo off
cd /d "%~dp0frontend"
where node.exe >nul 2>nul || (echo Install Node.js with npm first. & pause & exit /b 1)
if not exist node_modules\.bin\vite.cmd (
 call npm.cmd ci
 if errorlevel 1 (pause & exit /b 1)
)
if not exist dist\index.html (
 call npm.cmd run build
 if errorlevel 1 (pause & exit /b 1)
)
node launch.mjs %*
if errorlevel 1 (pause & exit /b 1)
