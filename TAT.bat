@echo off
setlocal
title Quan ly khach san - Tat
cd /d "%~dp0"
docker compose stop
if errorlevel 1 goto loi
echo.
echo Da tat. Du lieu van duoc giu, bam dup CHAY.bat de chay lai.
ping -n 6 127.0.0.1 >nul
exit /b 0

:loi
echo.
echo Khong tat duoc. Neu Docker Desktop dang dong thi phan mem cung da tat roi.
pause
exit /b 1
