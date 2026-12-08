@echo off
REM Fix broken node_modules (EPERM) and start the dev server
cd /d "%~dp0"

echo [1/4] Stopping running node processes (old dev servers)...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/4] Removing broken node_modules...
if exist node_modules rmdir /s /q node_modules
if exist node_modules (
  echo FAILED: node_modules is still locked. Close VS Code and run this file again.
  pause
  exit /b 1
)

echo [3/4] Clean install with npm ci...
call npm ci
if errorlevel 1 (
  echo FAILED: npm ci did not finish. See the messages above.
  pause
  exit /b 1
)

echo [4/4] Starting dev server at http://127.0.0.1:5173 ...
call npm run dev
pause
