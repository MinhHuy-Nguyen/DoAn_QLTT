-- TV4: dịch vụ, hóa đơn, thanh toán
SET NAMES utf8mb4;
USE qlks;

-- 1. Dịch vụ bán chạy
SELECT dv.TenDV, SUM(sd.SoLuong) AS SoLuong, SUM(sd.SoLuong * sd.DonGia) AS DoanhThu
FROM DICH_VU dv JOIN SU_DUNG_DV sd ON sd.MaDV = dv.MaDV GROUP BY dv.MaDV, dv.TenDV ORDER BY DoanhThu DESC;

-- 2. Tiền thu theo phương thức và loại giao dịch
SELECT PhuongThuc, LoaiGiaoDich, COUNT(*) AS SoGiaoDich, SUM(SoTien) AS TongTien
FROM THANH_TOAN GROUP BY PhuongThuc, LoaiGiaoDich ORDER BY PhuongThuc, LoaiGiaoDich;

-- 3. Khách đang lưu trú còn phải trả bao nhiêu
SELECT dp.MaDP, kh.HoTen, fn_TongPhaiTra(dp.MaDP) AS PhaiTra, fn_DaThu(dp.MaDP) AS DaThu, fn_ConPhaiTra(dp.MaDP) AS ConLai
FROM DAT_PHONG dp JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH WHERE dp.TrangThai = 'DANG_LUU_TRU' ORDER BY ConLai DESC;

-- 4. Hóa đơn cao hơn mức trung bình (truy vấn con)
SELECT hd.MaHD, kh.HoTen, hd.TongTien FROM HOA_DON hd
JOIN DAT_PHONG dp ON dp.MaDP = hd.MaDP JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH
WHERE hd.TongTien > (SELECT AVG(TongTien) FROM HOA_DON) ORDER BY hd.TongTien DESC;

-- 5. Đối chiếu hóa đơn với số tính lại từ chi tiết (kết quả phải rỗng)
SELECT hd.MaHD, hd.TienPhong, fn_TinhTienPhong(hd.MaDP) AS TinhLaiPhong, hd.TienDichVu, fn_TinhTienDichVu(hd.MaDP) AS TinhLaiDV
FROM HOA_DON hd WHERE hd.TienPhong <> fn_TinhTienPhong(hd.MaDP) OR hd.TienDichVu <> fn_TinhTienDichVu(hd.MaDP);
