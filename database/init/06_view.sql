-- =====================================================================
-- 06. VIEW
-- =====================================================================
SET NAMES utf8mb4;
USE qlks;

CREATE VIEW vw_TinhTrangPhong AS
SELECT p.MaPhong, p.SoPhong, p.Tang, p.MaLoai, lp.TenLoai, lp.SucChua, lp.SoGiuong, lp.GiaNiemYet,
       p.TrangThaiSuDung, p.TrangThaiVeSinh, o.MaDP, o.TenKhach, o.NgayTraDuKien
FROM PHONG p
JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai
LEFT JOIN (
  SELECT ct.MaPhong, dp.MaDP, kh.HoTen AS TenKhach, dp.NgayTraDuKien
  FROM CT_DAT_PHONG ct
  JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP AND dp.TrangThai = 'DANG_LUU_TRU'
  JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH
) o ON o.MaPhong = p.MaPhong;

CREATE VIEW vw_DonDatPhong AS
SELECT dp.MaDP, dp.MaKH, kh.HoTen, kh.SDT, dp.MaNV, dp.NgayDat, dp.NgayNhanDuKien, dp.NgayTraDuKien, dp.TrangThai,
       fn_SoDem(dp.NgayNhanDuKien, dp.NgayTraDuKien) AS SoDem,
       (SELECT GROUP_CONCAT(p.SoPhong ORDER BY p.SoPhong SEPARATOR ', ')
        FROM CT_DAT_PHONG ct JOIN PHONG p ON p.MaPhong = ct.MaPhong WHERE ct.MaDP = dp.MaDP) AS DanhSachPhong,
       fn_TongPhaiTra(dp.MaDP) AS TongPhaiTra,
       fn_DaThu(dp.MaDP) AS DaThu,
       fn_ConPhaiTra(dp.MaDP) AS ConPhaiTra
FROM DAT_PHONG dp JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH;

CREATE VIEW vw_LichSuDatPhong AS
SELECT ls.MaLS, ls.MaDP, kh.HoTen AS TenKhach, ls.TrangThaiCu, ls.TrangThaiMoi, ls.ThoiDiem,
       ls.MaNV, COALESCE(nv.HoTen, 'Hệ thống') AS NguoiThucHien
FROM LICH_SU_DAT_PHONG ls
JOIN DAT_PHONG dp ON dp.MaDP = ls.MaDP
JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH
LEFT JOIN NHAN_VIEN nv ON nv.MaNV = ls.MaNV;

-- Doanh thu theo ngày, chỉ tính hóa đơn đã thanh toán đủ.
CREATE VIEW vw_DoanhThu AS
SELECT DATE(NgayLap) AS Ngay, COUNT(*) AS SoHoaDon, SUM(TienPhong) AS TienPhong, SUM(TienDichVu) AS TienDichVu,
       SUM(PhuThu) AS PhuThu, SUM(GiamGia) AS GiamGia, SUM(TongTien) AS DoanhThu
FROM HOA_DON WHERE TrangThai = 'DA_THANH_TOAN'
GROUP BY DATE(NgayLap);

-- Công suất từng đêm trong 90 ngày gần nhất.
CREATE VIEW vw_CongSuatPhong AS
WITH RECURSIVE ngay AS (
  SELECT CURDATE() - INTERVAL 89 DAY AS Ngay
  UNION ALL SELECT Ngay + INTERVAL 1 DAY FROM ngay WHERE Ngay < CURDATE())
SELECT n.Ngay, (SELECT COUNT(*) FROM PHONG) AS TongPhong, COUNT(o.MaCTDP) AS PhongCoKhach,
       ROUND(100 * COUNT(o.MaCTDP) / (SELECT COUNT(*) FROM PHONG), 1) AS CongSuat
FROM ngay n
LEFT JOIN (SELECT ct.MaCTDP, dp.NgayNhanDuKien, dp.NgayTraDuKien
           FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
           WHERE dp.TrangThai IN ('DANG_LUU_TRU','DA_TRA_PHONG')) o
       ON n.Ngay >= o.NgayNhanDuKien AND n.Ngay < o.NgayTraDuKien
GROUP BY n.Ngay;

CREATE VIEW vw_PhongCanDon AS
SELECT p.MaPhong, p.SoPhong, p.Tang, lp.TenLoai, p.TrangThaiSuDung, p.TrangThaiVeSinh,
       vs.MaVS, vs.MaNV, nv.HoTen AS NguoiDon, vs.KetQua, vs.BatDau,
       EXISTS (SELECT 1 FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
               WHERE ct.MaPhong = p.MaPhong AND dp.TrangThai = 'DA_XAC_NHAN'
                 AND dp.NgayNhanDuKien = CURDATE()) AS CoKhachDenHomNay
FROM PHONG p
JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai
LEFT JOIN VE_SINH vs ON vs.MaPhong = p.MaPhong AND vs.KetQua IN ('CHO_DON','DANG_DON')
LEFT JOIN NHAN_VIEN nv ON nv.MaNV = vs.MaNV
WHERE p.TrangThaiVeSinh <> 'SACH';

CREATE VIEW vw_LichBaoTri AS
SELECT bt.MaBT, bt.MaPhong, p.SoPhong, p.Tang, bt.TuNgay, bt.DenNgay, bt.NoiDung, bt.ChiPhi, bt.TrangThai,
       bt.MaNV, nv.HoTen AS NguoiPhuTrach,
       (bt.TrangThai IN ('CHO_XU_LY','DANG_XU_LY') AND bt.DenNgay < CURDATE()) AS QuaHan
FROM BAO_TRI bt JOIN PHONG p ON p.MaPhong = bt.MaPhong JOIN NHAN_VIEN nv ON nv.MaNV = bt.MaNV;
