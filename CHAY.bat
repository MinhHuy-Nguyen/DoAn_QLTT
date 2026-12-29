@echo off
setlocal
title Quan ly khach san - Khoi dong
cd /d "%~dp0"

if exist docker-compose.yml goto kiemtradocker
echo Khong thay ma nguon. Hay giai nen toan bo file zip roi chay lai CHAY.bat
echo trong thu muc vua giai nen, khong chay truc tiep trong file zip.
goto loi

:kiemtradocker
where docker >nul 2>nul
if not errorlevel 1 goto kiemtramay
echo May chua cai Docker Desktop, hoac vua cai ma chua khoi dong lai may.
echo Tai tai: https://www.docker.com/products/docker-desktop/
goto loi

:kiemtramay
docker info >nul 2>nul
if not errorlevel 1 goto chay
echo Dang mo Docker Desktop, cho khoang 1 den 3 phut...
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
set LAN=0

:cho
set /a LAN+=1
if %LAN% GTR 60 goto dockerkhongchay
ping -n 6 127.0.0.1 >nul
docker info >nul 2>nul
if errorlevel 1 goto cho
goto chay

:dockerkhongchay
echo Docker Desktop chua san sang. Hay mo Docker Desktop, doi den khi no bao
echo dang chay, roi bam dup CHAY.bat lai.
goto loi

:chay
echo Dang khoi dong. Lan dau can Internet va mat vai phut, xin dung dong cua so nay.
docker compose build
if errorlevel 1 echo Khong dung lai duoc ban moi, thu dung ban da co tren may...
docker compose up -d --no-build --wait
if errorlevel 1 goto khongchayduoc

set CONG=8080
for /f "tokens=2 delims=:" %%p in ('docker compose port frontend 80') do set CONG=%%p
start "" "http://localhost:%CONG%"
echo.
echo Da chay xong: http://localhost:%CONG%
echo Tai khoan: quanly, letan, ketoan, buongphong. Mat khau: Khachsan@123
echo Muon tat thi bam dup TAT.bat.
ping -n 11 127.0.0.1 >nul
exit /b 0

:khongchayduoc
echo.
echo Khong khoi dong duoc. Nguyen nhan hay gap:
echo - Lan dau chay ma khong co Internet.
echo - Cong 8080 hoac 3307 dang bi chuong trinh khac dung. Xem cach doi cong trong README.md.
echo Hay chup lai cua so nay neu can nho ho tro.

:loi
echo.
pause
exit /b 1
