-- =====================================================================
-- 03. HÀM (FUNCTION)
-- MySQL không cho hàm trả về bảng, nên fn_PhongTrong trả về SỐ phòng trống;
-- danh sách chi tiết lấy bằng thủ tục sp_DanhSachPhongTrong (dùng chung điều kiện).
-- =====================================================================
SET NAMES utf8mb4;
USE qlks;
DELIMITER $$

-- Phòng có trống trong [p_Nhan, p_Tra) không? p_BoQuaMaDP: bỏ qua chính đơn đang đổi ngày.
CREATE FUNCTION fn_KiemTraPhongTrong(p_MaPhong INT, p_Nhan DATE, p_Tra DATE, p_BoQuaMaDP INT)
RETURNS TINYINT
READS SQL DATA
BEGIN
  -- Trùng khi: nhận A < trả B VÀ nhận B < trả A. Khách ở quá hạn vẫn giữ phòng đến hết hôm nay.
  IF EXISTS (
    SELECT 1
    FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
    WHERE ct.MaPhong = p_MaPhong
      AND dp.TrangThai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_LUU_TRU')
      AND dp.MaDP <> COALESCE(p_BoQuaMaDP, 0)
      AND dp.NgayNhanDuKien < p_Tra
      AND p_Nhan < IF(dp.TrangThai = 'DANG_LUU_TRU',
                      GREATEST(dp.NgayTraDuKien, IF(dp.NgayTraDuKien < CURDATE(), CURDATE() + INTERVAL 1 DAY, dp.NgayTraDuKien)),
                      dp.NgayTraDuKien)
  ) THEN RETURN 0; END IF;

  -- Phiếu bảo trì chưa đóng khóa phòng đến hết DenNgay (quá hạn thì khóa đến khi hoàn tất).
  IF EXISTS (
    SELECT 1 FROM BAO_TRI bt
    WHERE bt.MaPhong = p_MaPhong
      AND bt.TrangThai IN ('CHO_XU_LY','DANG_XU_LY')
      AND bt.TuNgay < p_Tra
      AND p_Nhan <= GREATEST(bt.DenNgay, CURDATE())
  ) THEN RETURN 0; END IF;
  RETURN 1;
END$$

CREATE FUNCTION fn_PhongTrong(p_Nhan DATE, p_Tra DATE, p_MaLoai INT)
RETURNS INT
READS SQL DATA
BEGIN
  DECLARE v_So INT;
  SELECT COUNT(*) INTO v_So
  FROM PHONG p
  WHERE (p_MaLoai IS NULL OR p.MaLoai = p_MaLoai)
    AND fn_KiemTraPhongTrong(p.MaPhong, p_Nhan, p_Tra, NULL) = 1;
  RETURN v_So;
END$$

-- Số đêm tính tiền, tối thiểu 1.
CREATE FUNCTION fn_SoDem(p_Nhan DATE, p_Tra DATE)
RETURNS INT
DETERMINISTIC NO SQL
RETURN GREATEST(1, DATEDIFF(p_Tra, p_Nhan))$$

-- Tiền phòng của cả đơn = tổng (đơn giá đã chốt x số đêm).
CREATE FUNCTION fn_TinhTienPhong(p_MaDP INT)
RETURNS DECIMAL(12,0)
READS SQL DATA
BEGIN
  DECLARE v_Tien DECIMAL(12,0);
  SELECT COALESCE(SUM(ct.DonGia * fn_SoDem(dp.NgayNhanDuKien, dp.NgayTraDuKien)), 0) INTO v_Tien
  FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
  WHERE ct.MaDP = p_MaDP;
  RETURN v_Tien;
END$$

CREATE FUNCTION fn_TinhTienDichVu(p_MaDP INT)
RETURNS DECIMAL(12,0)
READS SQL DATA
BEGIN
  DECLARE v_Tien DECIMAL(12,0);
  SELECT COALESCE(SUM(sd.SoLuong * sd.DonGia), 0) INTO v_Tien
  FROM SU_DUNG_DV sd JOIN CT_DAT_PHONG ct ON ct.MaCTDP = sd.MaCTDP
  WHERE ct.MaDP = p_MaDP;
  RETURN v_Tien;
END$$

-- Phụ thu trả muộn so với 12:00 ngày trả: đến 15h 30%, đến 18h 50%, sau 18h 100% giá 1 đêm;
-- mỗi ngày quá hạn trọn vẹn cộng thêm 100%.
CREATE FUNCTION fn_TinhPhuThu(p_MaDP INT, p_ThoiDiem DATETIME)
RETURNS DECIMAL(12,0)
READS SQL DATA
BEGIN
  DECLARE v_NgayTra DATE;
  DECLARE v_GiaMotDem DECIMAL(12,0);
  DECLARE v_SoNgay INT;
  DECLARE v_TyLe DECIMAL(6,2) DEFAULT 0;
  SELECT NgayTraDuKien INTO v_NgayTra FROM DAT_PHONG WHERE MaDP = p_MaDP;
  SELECT COALESCE(SUM(DonGia), 0) INTO v_GiaMotDem FROM CT_DAT_PHONG WHERE MaDP = p_MaDP;
  SET v_SoNgay = DATEDIFF(p_ThoiDiem, v_NgayTra);
  IF v_SoNgay < 0 THEN RETURN 0; END IF;
  SET v_TyLe = v_SoNgay + CASE
    WHEN TIME(p_ThoiDiem) <= '12:00:00' THEN 0
    WHEN TIME(p_ThoiDiem) <= '15:00:00' THEN 0.3
    WHEN TIME(p_ThoiDiem) <= '18:00:00' THEN 0.5
    ELSE 1 END;
  RETURN ROUND(v_GiaMotDem * v_TyLe);
END$$

-- Phí hủy: đơn chưa xác nhận luôn miễn phí. Đơn đã xác nhận: trước giờ nhận phòng (14:00)
-- từ 48 giờ trở lên miễn phí, muộn hơn thu 1 đêm.
CREATE FUNCTION fn_TinhPhiHuy(p_MaDP INT, p_ThoiDiem DATETIME)
RETURNS DECIMAL(12,0)
READS SQL DATA
BEGIN
  DECLARE v_GioNhan DATETIME;
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_Phi DECIMAL(12,0);
  SELECT TIMESTAMP(NgayNhanDuKien, '14:00:00'), TrangThai INTO v_GioNhan, v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP;
  IF v_TrangThai = 'CHO_XAC_NHAN' THEN RETURN 0; END IF;
  IF p_ThoiDiem <= v_GioNhan - INTERVAL 48 HOUR THEN RETURN 0; END IF;
  SELECT COALESCE(SUM(DonGia), 0) INTO v_Phi FROM CT_DAT_PHONG WHERE MaDP = p_MaDP;
  RETURN v_Phi;
END$$

-- Đã thu ròng = cọc + thanh toán - hoàn.
CREATE FUNCTION fn_DaThu(p_MaDP INT)
RETURNS DECIMAL(12,0)
READS SQL DATA
BEGIN
  DECLARE v_Tien DECIMAL(12,0);
  SELECT COALESCE(SUM(IF(LoaiGiaoDich = 'HOAN', -SoTien, SoTien)), 0) INTO v_Tien
  FROM THANH_TOAN WHERE MaDP = p_MaDP;
  RETURN v_Tien;
END$$

-- Tổng phải trả: phí hủy nếu đơn hủy/không đến; theo hóa đơn nếu đã lập; còn lại là tạm tính.
CREATE FUNCTION fn_TongPhaiTra(p_MaDP INT)
RETURNS DECIMAL(12,0)
READS SQL DATA
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_Tong DECIMAL(12,0);
  SELECT TrangThai INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP;
  IF v_TrangThai IN ('DA_HUY','KHONG_DEN') THEN
    SELECT COALESCE(MAX(PhiHuy), 0) INTO v_Tong FROM HUY_PHONG WHERE MaDP = p_MaDP;
    RETURN v_Tong;
  END IF;
  SELECT MAX(TongTien) INTO v_Tong FROM HOA_DON WHERE MaDP = p_MaDP;
  RETURN COALESCE(v_Tong, fn_TinhTienPhong(p_MaDP) + fn_TinhTienDichVu(p_MaDP));
END$$

-- Còn phải trả = tổng tiền - các khoản đã thu + khoản đã hoàn. Số âm nghĩa là cần hoàn lại khách.
CREATE FUNCTION fn_ConPhaiTra(p_MaDP INT)
RETURNS DECIMAL(12,0)
READS SQL DATA
RETURN fn_TongPhaiTra(p_MaDP) - fn_DaThu(p_MaDP)$$

-- Tiền cọc tối thiểu để xác nhận đơn: 30% tiền phòng dự kiến.
CREATE FUNCTION fn_CocToiThieu(p_MaDP INT)
RETURNS DECIMAL(12,0)
READS SQL DATA
RETURN ROUND(fn_TinhTienPhong(p_MaDP) * 0.3)$$

DELIMITER ;
