-- TV5: lịch sử, báo cáo
SET NAMES utf8mb4;
USE qlks;

-- 1. Doanh thu theo tháng
SELECT DATE_FORMAT(Ngay, '%Y-%m') AS Thang, SUM(SoHoaDon) AS SoHoaDon, SUM(DoanhThu) AS DoanhThu
FROM vw_DoanhThu GROUP BY Thang ORDER BY Thang;

-- 2. Tháng có doanh thu cao nhất (truy vấn con)
SELECT Thang, DoanhThu FROM (
  SELECT DATE_FORMAT(NgayLap, '%Y-%m') AS Thang, SUM(TongTien) AS DoanhThu FROM HOA_DON WHERE TrangThai = 'DA_THANH_TOAN' GROUP BY Thang) t
ORDER BY DoanhThu DESC LIMIT 1;

-- 3. Công suất trung bình theo thứ trong tuần
SELECT WEEKDAY(Ngay) + 2 AS Thu, ROUND(AVG(CongSuat), 1) AS CongSuatTB FROM vw_CongSuatPhong GROUP BY Thu ORDER BY Thu;

-- 4. Thời gian trung bình (giờ) từ lúc đặt đến lúc xác nhận
SELECT ROUND(AVG(TIMESTAMPDIFF(MINUTE, a.ThoiDiem, b.ThoiDiem)) / 60, 1) AS SoGioTrungBinh
FROM LICH_SU_DAT_PHONG a JOIN LICH_SU_DAT_PHONG b ON b.MaDP = a.MaDP AND b.TrangThaiMoi = 'DA_XAC_NHAN'
WHERE a.TrangThaiMoi = 'CHO_XAC_NHAN';

-- 5. Số lần đổi trạng thái do mỗi nhân viên thực hiện
SELECT NguoiThucHien, TrangThaiMoi, COUNT(*) AS SoLan FROM vw_LichSuDatPhong
GROUP BY NguoiThucHien, TrangThaiMoi ORDER BY NguoiThucHien, SoLan DESC;

-- 6. Đối chiếu: tổng báo cáo phải bằng tổng hóa đơn (ChenhLech = 0)
SELECT (SELECT SUM(DoanhThu) FROM vw_DoanhThu) - (SELECT SUM(TongTien) FROM HOA_DON WHERE TrangThai = 'DA_THANH_TOAN') AS ChenhLech;
