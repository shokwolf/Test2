@echo off
chcp 65001 >nul
echo ============================================================
echo   Federal Supreme Court Archive - Windows EXE Builder
echo ============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js is not installed. Please install Node.js LTS from https://nodejs.org
  pause
  exit /b 1
)

echo [1/4] Installing project dependencies...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)

echo [2/4] Building web application into dist\ ...
call npm run build
if %errorlevel% neq 0 (
  echo [ERROR] Vite build failed.
  pause
  exit /b 1
)

echo [3/4] Installing Electron packager (without modifying package.json)...
call npm install --no-save electron@35.1.5 electron-builder@26.0.12
if %errorlevel% neq 0 (
  echo [ERROR] Failed to install Electron tools.
  pause
  exit /b 1
)

echo [4/4] Packaging Windows Setup (.exe) and Portable (.exe)...
call npx electron-builder --config electron-builder.yml --win
if %errorlevel% neq 0 (
  echo [ERROR] Electron Builder failed.
  pause
  exit /b 1
)

echo.
echo [DONE] Your Windows .exe installer and portable .exe are ready inside:
echo        dist-electron\
echo.
pause
