-- Đối chiếu công thức tính tiền với kết quả tính tay (xem docs/03-xu-ly-thong-tin.md).
-- Chạy trong transaction rồi ROLLBACK nên không thay đổi dữ liệu.
SET NAMES utf8mb4;
USE qlks;
SET @n = CURDATE() + INTERVAL 200 DAY;
START TRANSACTION;

-- Ví dụ 1: phòng 600.000 x 2 đêm, 2 suất ăn 150.000, giảm 50.000, trả đúng giờ
INSERT INTO DAT_PHONG(MaKH, MaNV, NgayNhanDuKien, NgayTraDuKien, TrangThai) VALUES (1, 2, @n, @n + INTERVAL 2 DAY, 'DANG_LUU_TRU');
SET @a = LAST_INSERT_ID();
INSERT INTO CT_DAT_PHONG(MaDP, MaPhong, DonGia, SoKhach, ThoiDiemCheckIn) VALUES (@a, 3, 600000, 2, NOW());
INSERT INTO SU_DUNG_DV(MaCTDP, MaDV, MaNV, SoLuong, DonGia) VALUES (LAST_INSERT_ID(), 1, 2, 2, 150000);
-- Ví dụ 2: hai phòng 1.100.000 và 1.400.000 x 3 đêm, đưa đón 350.000, trả lúc 14:30
INSERT INTO DAT_PHONG(MaKH, MaNV, NgayNhanDuKien, NgayTraDuKien, TrangThai) VALUES (2, 2, @n, @n + INTERVAL 3 DAY, 'DANG_LUU_TRU');
SET @b = LAST_INSERT_ID();
INSERT INTO CT_DAT_PHONG(MaDP, MaPhong, DonGia, SoKhach, ThoiDiemCheckIn) VALUES (@b, 12, 1100000, 2, NOW());
INSERT INTO SU_DUNG_DV(MaCTDP, MaDV, MaNV, SoLuong, DonGia) VALUES (LAST_INSERT_ID(), 8, 2, 1, 350000);
INSERT INTO CT_DAT_PHONG(MaDP, MaPhong, DonGia, SoKhach, ThoiDiemCheckIn) VALUES (@b, 15, 1400000, 2, NOW());
-- Ví dụ 3: phòng 1.500.000 x 1 đêm, trả trễ 1 ngày lúc 16:00
INSERT INTO DAT_PHONG(MaKH, MaNV, NgayNhanDuKien, NgayTraDuKien, TrangThai) VALUES (3, 2, @n, @n + INTERVAL 1 DAY, 'DANG_LUU_TRU');
SET @c = LAST_INSERT_ID();
INSERT INTO CT_DAT_PHONG(MaDP, MaPhong, DonGia, SoKhach, ThoiDiemCheckIn) VALUES (@c, 17, 1500000, 2, NOW());
-- Ví dụ 4: đơn đã xác nhận, phòng 450.000 x 2 đêm; hủy đúng 48 giờ và hủy trước 47 giờ 59 phút
INSERT INTO DAT_PHONG(MaKH, MaNV, NgayNhanDuKien, NgayTraDuKien, TrangThai) VALUES (4, 2, @n, @n + INTERVAL 2 DAY, 'DA_XAC_NHAN');
SET @d = LAST_INSERT_ID();
INSERT INTO CT_DAT_PHONG(MaDP, MaPhong, DonGia, SoKhach) VALUES (@d, 1, 450000, 1);
-- Ví dụ 5: như ví dụ 4 nhưng đơn chưa xác nhận, phòng khác
INSERT INTO DAT_PHONG(MaKH, MaNV, NgayNhanDuKien, NgayTraDuKien) VALUES (5, 2, @n, @n + INTERVAL 2 DAY);
SET @e = LAST_INSERT_ID();
INSERT INTO CT_DAT_PHONG(MaDP, MaPhong, DonGia, SoKhach) VALUES (@e, 2, 450000, 1);
SET @gio = TIMESTAMP(@n, '14:00:00');

SELECT t.*, IF(TinhTay = HeThong, 'ĐÚNG', 'SAI') AS KetLuan FROM (
  SELECT '1. Tổng hóa đơn' AS ViDu, 1450000 AS TinhTay, fn_TinhTienPhong(@a) + fn_TinhTienDichVu(@a) + fn_TinhPhuThu(@a, TIMESTAMP(@n + INTERVAL 2 DAY, '11:30:00')) - 50000 AS HeThong
  UNION ALL SELECT '1. Cọc tối thiểu', 360000, fn_CocToiThieu(@a)
  UNION ALL SELECT '2. Phụ thu trả muộn', 750000, fn_TinhPhuThu(@b, TIMESTAMP(@n + INTERVAL 3 DAY, '14:30:00'))
  UNION ALL SELECT '2. Tổng hóa đơn', 8600000, fn_TinhTienPhong(@b) + fn_TinhTienDichVu(@b) + fn_TinhPhuThu(@b, TIMESTAMP(@n + INTERVAL 3 DAY, '14:30:00'))
  UNION ALL SELECT '3. Phụ thu trả muộn', 2250000, fn_TinhPhuThu(@c, TIMESTAMP(@n + INTERVAL 2 DAY, '16:00:00'))
  UNION ALL SELECT '3. Tổng hóa đơn', 3750000, fn_TinhTienPhong(@c) + fn_TinhPhuThu(@c, TIMESTAMP(@n + INTERVAL 2 DAY, '16:00:00'))
  UNION ALL SELECT '4. Hủy đúng 48 giờ', 0, fn_TinhPhiHuy(@d, @gio - INTERVAL 48 HOUR)
  UNION ALL SELECT '4. Hủy muộn hơn 48 giờ', 450000, fn_TinhPhiHuy(@d, @gio - INTERVAL 48 HOUR + INTERVAL 1 MINUTE)
  UNION ALL SELECT '5. Hủy muộn, chưa xác nhận', 0, fn_TinhPhiHuy(@e, @gio - INTERVAL 1 HOUR)
) t;
ROLLBACK;
