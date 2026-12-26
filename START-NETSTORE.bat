@echo off
title NETSTORE - Windows
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo.
    echo Install gagal. Pastikan Node.js dan internet tersedia.
    pause
    exit /b 1
  )
)
if not exist .env (
  copy .env.example .env >nul
  echo File .env dibuat. Edit JWT_SECRET sebelum dipakai.
)
echo.
echo NETSTORE akan berjalan...
echo Buka http://localhost:5173
echo.
call npm run dev
pause
