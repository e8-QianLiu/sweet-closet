@echo off
chcp 65001 >nul
title Sweet Closet - Local Server
cd /d "%~dp0"

echo.
echo   ============================================
echo     Sweet Closet - 3D Paper Doll Dress-Up
echo       Starting local server...
echo   ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   [ERROR] Node.js was not found on this machine.
  echo.
  echo   Please install Node.js 18 or newer:
  echo       https://nodejs.org/zh-cn/download
  echo.
  echo   Then double-click this file again.
  echo.
  pause
  exit /b 1
)

node server.mjs 8080

echo.
echo   Server stopped.
pause
