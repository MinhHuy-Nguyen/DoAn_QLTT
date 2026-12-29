@echo off
setlocal
title Quan ly khach san - Lam moi du lieu
cd /d "%~dp0"
echo Dua phan mem ve du lieu mau ban dau, tinh theo ngay hom nay.
echo MOI DU LIEU DA NHAP VA CAC BAN SAO LUU TRONG PHAN MEM SE BI XOA.
echo.
set TRALOI=
set /p TRALOI=Go XOA roi nhan Enter de tiep tuc, hoac chi nhan Enter de thoi: 
if /i "%TRALOI%"=="XOA" goto xoa
echo Khong thay doi gi.
ping -n 4 127.0.0.1 >nul
exit /b 0

:xoa
docker compose down -v
if errorlevel 1 goto loi
call "%~dp0CHAY.bat"
exit /b

:loi
echo.
echo Khong xoa duoc. Hay mo Docker Desktop, doi den khi no dang chay roi thu lai.
pause
exit /b 1
