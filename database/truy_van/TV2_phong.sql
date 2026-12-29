-- TV2: loại phòng, phòng
SET NAMES utf8mb4;
USE qlks;

-- 1. Số phòng theo loại và trạng thái sử dụng
SELECT lp.TenLoai, COUNT(*) AS TongPhong, SUM(p.TrangThaiSuDung = 'TRONG') AS Trong,
       SUM(p.TrangThaiSuDung = 'DANG_SU_DUNG') AS CoKhach, SUM(p.TrangThaiSuDung = 'BAO_TRI') AS BaoTri
FROM LOAI_PHONG lp JOIN PHONG p ON p.MaLoai = lp.MaLoai GROUP BY lp.MaLoai, lp.TenLoai;

-- 2. Loại phòng có giá cao hơn giá trung bình (truy vấn con)
SELECT TenLoai, GiaNiemYet FROM LOAI_PHONG
WHERE GiaNiemYet > (SELECT AVG(GiaNiemYet) FROM LOAI_PHONG) ORDER BY GiaNiemYet;

-- 3. Số phòng trống 3 đêm tới theo từng loại (dùng hàm)
SELECT MaLoai, TenLoai, fn_PhongTrong(CURDATE(), CURDATE() + INTERVAL 3 DAY, MaLoai) AS SoPhongTrong FROM LOAI_PHONG;

-- 4. Năm phòng được thuê nhiều đêm nhất
SELECT p.SoPhong, lp.TenLoai, COUNT(*) AS SoLuot, SUM(fn_SoDem(dp.NgayNhanDuKien, dp.NgayTraDuKien)) AS SoDem
FROM PHONG p JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai
JOIN CT_DAT_PHONG ct ON ct.MaPhong = p.MaPhong JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
WHERE dp.TrangThai IN ('DANG_LUU_TRU','DA_TRA_PHONG')
GROUP BY p.MaPhong, p.SoPhong, lp.TenLoai ORDER BY SoDem DESC LIMIT 5;

-- 5. Phòng không có khách ở trong 30 ngày qua
SELECT p.SoPhong, p.TrangThaiSuDung FROM PHONG p
WHERE p.MaPhong NOT IN (
  SELECT ct.MaPhong FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
  WHERE dp.TrangThai IN ('DANG_LUU_TRU','DA_TRA_PHONG') AND dp.NgayTraDuKien > CURDATE() - INTERVAL 30 DAY);
