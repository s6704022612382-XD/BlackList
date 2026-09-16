@echo off
title Install Packages - Blacklist Seller
cd /d "%~dp0"

echo ========================================================
echo   Installing Packages (npm install)...
echo ========================================================
echo.

:: Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not found!
    echo Please download and install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js detected:
node -v
echo [OK] npm detected:
npm -v
echo.
echo Running 'npm install'... Please wait...
echo.

call npm install

if %errorlevel% equ 0 (
    echo.
    echo ========================================================
    echo   [SUCCESS] Packages installed successfully!
    echo   Run 'start.bat' or 'npm run dev' to start the app.
    echo ========================================================
) else (
    echo.
    echo ========================================================
    echo   [ERROR] Failed to install packages.
    echo ========================================================
)

echo.
pause
