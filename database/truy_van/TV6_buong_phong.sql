-- TV6: vệ sinh, bảo trì
SET NAMES utf8mb4;
USE qlks;

-- 1. Phòng cần dọn, ưu tiên phòng có khách đến hôm nay
SELECT SoPhong, TrangThaiVeSinh, NguoiDon, KetQua, CoKhachDenHomNay FROM vw_PhongCanDon ORDER BY CoKhachDenHomNay DESC, SoPhong;

-- 2. Số phòng đã dọn và thời gian dọn trung bình của mỗi nhân viên
SELECT nv.HoTen, COUNT(*) AS SoLan, ROUND(AVG(TIMESTAMPDIFF(MINUTE, vs.BatDau, vs.KetThuc))) AS SoPhutTB, SUM(vs.KetQua = 'KHONG_DAT') AS KhongDat
FROM VE_SINH vs JOIN NHAN_VIEN nv ON nv.MaNV = vs.MaNV WHERE vs.KetThuc IS NOT NULL GROUP BY nv.MaNV, nv.HoTen ORDER BY SoLan DESC;

-- 3. Chi phí bảo trì theo loại phòng
SELECT lp.TenLoai, COUNT(*) AS SoPhieu, SUM(bt.ChiPhi) AS TongChiPhi
FROM BAO_TRI bt JOIN PHONG p ON p.MaPhong = bt.MaPhong JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai
WHERE bt.TrangThai <> 'HUY' GROUP BY lp.MaLoai, lp.TenLoai ORDER BY TongChiPhi DESC;

-- 4. Phòng có chi phí bảo trì cao hơn trung bình các phiếu (truy vấn con)
SELECT p.SoPhong, bt.NoiDung, bt.ChiPhi FROM BAO_TRI bt JOIN PHONG p ON p.MaPhong = bt.MaPhong
WHERE bt.ChiPhi > (SELECT AVG(ChiPhi) FROM BAO_TRI WHERE TrangThai <> 'HUY') ORDER BY bt.ChiPhi DESC;

-- 5. Phòng từng có lần dọn không đạt
SELECT p.SoPhong, COUNT(*) AS SoLanKhongDat FROM VE_SINH vs JOIN PHONG p ON p.MaPhong = vs.MaPhong
WHERE vs.KetQua = 'KHONG_DAT' GROUP BY p.MaPhong, p.SoPhong ORDER BY SoLanKhongDat DESC;
