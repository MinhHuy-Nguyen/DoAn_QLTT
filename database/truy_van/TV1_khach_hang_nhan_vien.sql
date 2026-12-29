-- TV1: khách hàng, nhân viên, tài khoản
SET NAMES utf8mb4;
USE qlks;

-- 1. Khách đặt từ 2 đơn trở lên, kèm tổng đã chi (JOIN, GROUP BY, HAVING)
SELECT kh.MaKH, kh.HoTen, COUNT(DISTINCT dp.MaDP) AS SoDon, COALESCE(SUM(hd.TongTien), 0) AS TongChi
FROM KHACH_HANG kh JOIN DAT_PHONG dp ON dp.MaKH = kh.MaKH LEFT JOIN HOA_DON hd ON hd.MaDP = dp.MaDP
GROUP BY kh.MaKH, kh.HoTen HAVING COUNT(DISTINCT dp.MaDP) >= 2 ORDER BY TongChi DESC;

-- 2. Khách chưa từng đứng tên đơn nào (truy vấn con NOT EXISTS)
SELECT MaKH, HoTen, SDT FROM KHACH_HANG kh
WHERE NOT EXISTS (SELECT 1 FROM DAT_PHONG dp WHERE dp.MaKH = kh.MaKH);

-- 3. Số khách và số đơn theo quốc tịch
SELECT kh.QuocTich, COUNT(DISTINCT kh.MaKH) AS SoKhach, COUNT(dp.MaDP) AS SoDon
FROM KHACH_HANG kh LEFT JOIN DAT_PHONG dp ON dp.MaKH = kh.MaKH GROUP BY kh.QuocTich ORDER BY SoKhach DESC;

-- 4. Số đơn mỗi lễ tân đã lập và tỷ lệ đơn bị hủy
SELECT nv.MaNV, nv.HoTen, COUNT(dp.MaDP) AS SoDon, ROUND(100 * AVG(dp.TrangThai = 'DA_HUY'), 1) AS TyLeHuy
FROM NHAN_VIEN nv JOIN DAT_PHONG dp ON dp.MaNV = nv.MaNV GROUP BY nv.MaNV, nv.HoTen ORDER BY SoDon DESC;

-- 5. Nhân viên có tài khoản bị khóa hoặc chưa có tài khoản
SELECT nv.MaNV, nv.HoTen, nv.TrangThai, tk.TenDangNhap, COALESCE(tk.TrangThai, 'CHUA_CO') AS TaiKhoan
FROM NHAN_VIEN nv LEFT JOIN TAI_KHOAN tk ON tk.MaNV = nv.MaNV WHERE tk.TrangThai = 'KHOA' OR tk.MaNV IS NULL;
