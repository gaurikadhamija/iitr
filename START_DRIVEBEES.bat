@echo off
setlocal
cd /d "%~dp0"
title DriveEase / Drivebees Local Launcher

echo ========================================================
echo   DriveEase (Drivebees) - Local Windows Launcher
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [INFO] Node.js was not found on this computer.
    echo Opening the standalone browser version instead...
    if exist "DriveEase-standalone.html" (
        start "" "DriveEase-standalone.html"
        echo.
        echo DriveEase opened in standalone mode ^(no Node.js required^).
        echo For the full Vite dev server with hot features, install Node.js LTS from:
        echo https://nodejs.org/
    ) else (
        echo [ERROR] DriveEase-standalone.html was not found in this folder.
        echo Please install Node.js LTS from https://nodejs.org/ and re-run this script.
    )
    echo.
    pause
    exit /b 0
)

echo [OK] Node.js detected.
node -v
echo.

if not exist "node_modules" (
    echo Installing required packages ^(first-time setup only^)...
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo [ERROR] npm install failed. Check your internet connection and try again.
        echo Opening DriveEase-standalone.html as a fallback...
        if exist "DriveEase-standalone.html" start "" "DriveEase-standalone.html"
        pause
        exit /b 1
    )
    echo.
)

echo Starting DriveEase local server on http://localhost:3000 ...
echo Keep this window open while using the app. Press Ctrl+C to stop.
echo.

start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"
call npm run dev

echo.
echo DriveEase local server stopped.
pause
