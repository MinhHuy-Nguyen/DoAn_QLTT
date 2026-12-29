-- TV3: đặt phòng, hủy phòng, check-in
SET NAMES utf8mb4;
USE qlks;

-- 1. Khách dự kiến đến trong ngày
SELECT dp.MaDP, kh.HoTen, kh.SDT, GROUP_CONCAT(p.SoPhong) AS Phong, SUM(ct.SoKhach) AS SoKhach
FROM DAT_PHONG dp JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH
JOIN CT_DAT_PHONG ct ON ct.MaDP = dp.MaDP JOIN PHONG p ON p.MaPhong = ct.MaPhong
WHERE dp.NgayNhanDuKien = CURDATE() AND dp.TrangThai = 'DA_XAC_NHAN' GROUP BY dp.MaDP, kh.HoTen, kh.SDT;

-- 2. Đơn đặt từ 2 phòng trở lên
SELECT dp.MaDP, dp.TrangThai, COUNT(*) AS SoPhong, SUM(ct.DonGia) AS TienMotDem
FROM DAT_PHONG dp JOIN CT_DAT_PHONG ct ON ct.MaDP = dp.MaDP
GROUP BY dp.MaDP, dp.TrangThai HAVING COUNT(*) >= 2 ORDER BY SoPhong DESC, dp.MaDP;

-- 3. Lý do hủy phổ biến và tổng phí thu được
SELECT LyDo, COUNT(*) AS SoDon, SUM(PhiHuy) AS TongPhi FROM HUY_PHONG GROUP BY LyDo ORDER BY SoDon DESC;

-- 4. Danh sách khách đang lưu trú theo phòng
SELECT p.SoPhong, kh.HoTen, kh.CCCD_HoChieu, kh.QuocTich, dp.NgayTraDuKien
FROM LUU_TRU_KHACH lt JOIN KHACH_HANG kh ON kh.MaKH = lt.MaKH JOIN CT_DAT_PHONG ct ON ct.MaCTDP = lt.MaCTDP
JOIN PHONG p ON p.MaPhong = ct.MaPhong JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
WHERE dp.TrangThai = 'DANG_LUU_TRU' ORDER BY p.SoPhong;

-- 5. Đơn đã xác nhận có phòng chưa sẵn sàng để nhận khách hôm nay (truy vấn con)
SELECT dp.MaDP, kh.HoTen FROM DAT_PHONG dp JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH
WHERE dp.TrangThai = 'DA_XAC_NHAN' AND dp.NgayNhanDuKien = CURDATE()
  AND dp.MaDP IN (SELECT ct.MaDP FROM CT_DAT_PHONG ct JOIN PHONG p ON p.MaPhong = ct.MaPhong
                  WHERE p.TrangThaiVeSinh <> 'SACH' OR p.TrangThaiSuDung <> 'TRONG');

-- 6. Kiểm tra: mọi cặp đơn trùng phòng trùng ngày (kết quả phải rỗng)
SELECT a.MaDP AS DonA, b.MaDP AS DonB, a.MaPhong
FROM CT_DAT_PHONG a JOIN DAT_PHONG x ON x.MaDP = a.MaDP
JOIN CT_DAT_PHONG b ON b.MaPhong = a.MaPhong AND b.MaDP > a.MaDP JOIN DAT_PHONG y ON y.MaDP = b.MaDP
WHERE x.TrangThai NOT IN ('DA_HUY','KHONG_DEN') AND y.TrangThai NOT IN ('DA_HUY','KHONG_DEN')
  AND x.NgayNhanDuKien < y.NgayTraDuKien AND y.NgayNhanDuKien < x.NgayTraDuKien;
