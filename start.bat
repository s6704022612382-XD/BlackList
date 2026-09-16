@echo off
title Blacklist Seller - Dev Server
cd /d "%~dp0"

echo ========================================================
echo   Starting Blacklist Seller Application...
echo ========================================================
echo.

:: Check if node_modules exists
if not exist "node_modules\" (
    echo [INFO] node_modules not found. Installing packages first...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install packages.
        pause
        exit /b 1
    )
)

echo.
echo Dev Server starting at: http://localhost:8443/
echo Press Ctrl + C to stop the server.
echo.

call npm run dev

pause
