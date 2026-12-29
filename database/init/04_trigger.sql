-- =====================================================================
-- 04. TRIGGER
-- @MaNV_ThaoTac: biến phiên do thủ tục đặt, cho biết nhân viên đang thao tác.
-- =====================================================================
SET NAMES utf8mb4;
USE qlks;
DELIMITER $$

-- TV1: nhân viên nghỉ việc -> khóa tài khoản.
CREATE TRIGGER trg_NhanVien_KhoaTaiKhoan AFTER UPDATE ON NHAN_VIEN
FOR EACH ROW
BEGIN
  IF NEW.TrangThai = 'NGHI_VIEC' AND OLD.TrangThai <> 'NGHI_VIEC' THEN
    UPDATE TAI_KHOAN SET TrangThai = 'KHOA' WHERE MaNV = NEW.MaNV;
  END IF;
END$$

-- TV1: không mở lại tài khoản của người đã nghỉ việc.
CREATE TRIGGER trg_TaiKhoan_KiemTraMoKhoa BEFORE UPDATE ON TAI_KHOAN
FOR EACH ROW
BEGIN
  IF NEW.TrangThai = 'HOAT_DONG' AND OLD.TrangThai = 'KHOA'
     AND EXISTS (SELECT 1 FROM NHAN_VIEN WHERE MaNV = NEW.MaNV AND TrangThai = 'NGHI_VIEC') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nhân viên đã nghỉ việc, không thể mở lại tài khoản.';
  END IF;
END$$

-- TV2/TV6: phòng chưa dọn xong không được báo sạch.
CREATE TRIGGER trg_Phong_KiemTraSach BEFORE UPDATE ON PHONG
FOR EACH ROW
BEGIN
  IF NEW.TrangThaiVeSinh = 'SACH' AND OLD.TrangThaiVeSinh <> 'SACH' THEN
    IF OLD.TrangThaiVeSinh = 'CAN_DON'
       OR EXISTS (SELECT 1 FROM VE_SINH WHERE MaPhong = NEW.MaPhong AND KetQua IN ('CHO_DON','DANG_DON')) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phòng chưa dọn xong, không được báo sạch.';
    END IF;
  END IF;
END$$

-- TV3: chống đặt trùng phòng và quá sức chứa khi thêm chi tiết đặt phòng.
CREATE TRIGGER trg_CTDatPhong_ChongTrung BEFORE INSERT ON CT_DAT_PHONG
FOR EACH ROW
BEGIN
  DECLARE v_SucChua INT;
  DECLARE v_Gia DECIMAL(12,0);
  DECLARE v_Nhan, v_Tra DATE;
  -- Khóa dòng phòng: hai giao dịch cùng đặt một phòng phải xếp hàng.
  SELECT lp.SucChua, lp.GiaNiemYet INTO v_SucChua, v_Gia
  FROM PHONG p JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai
  WHERE p.MaPhong = NEW.MaPhong FOR UPDATE OF p;
  SELECT NgayNhanDuKien, NgayTraDuKien INTO v_Nhan, v_Tra FROM DAT_PHONG WHERE MaDP = NEW.MaDP;
  IF NEW.SoKhach > v_SucChua THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Số khách vượt quá sức chứa của phòng.';
  END IF;
  IF fn_KiemTraPhongTrong(NEW.MaPhong, v_Nhan, v_Tra, NEW.MaDP) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phòng đã được giữ hoặc đang bảo trì trong khoảng ngày này.';
  END IF;
  -- Chốt giá tại thời điểm đặt.
  SET NEW.DonGia = COALESCE(NEW.DonGia, v_Gia);
END$$

-- TV3: đổi ngày của đơn cũng phải kiểm tra trùng.
CREATE TRIGGER trg_DatPhong_KiemTraDoiNgay BEFORE UPDATE ON DAT_PHONG
FOR EACH ROW
BEGIN
  IF (NEW.NgayNhanDuKien <> OLD.NgayNhanDuKien OR NEW.NgayTraDuKien <> OLD.NgayTraDuKien) THEN
    IF OLD.TrangThai NOT IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_LUU_TRU') THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Đơn đã kết thúc, không thể đổi ngày.';
    END IF;
    IF EXISTS (SELECT 1 FROM CT_DAT_PHONG ct WHERE ct.MaDP = NEW.MaDP
               AND fn_KiemTraPhongTrong(ct.MaPhong, NEW.NgayNhanDuKien, NEW.NgayTraDuKien, NEW.MaDP) = 0) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Có phòng trong đơn không còn trống ở khoảng ngày mới.';
    END IF;
  END IF;
END$$

-- TV3: không xóa đơn, chỉ đổi trạng thái.
CREATE TRIGGER trg_DatPhong_KhongXoa BEFORE DELETE ON DAT_PHONG
FOR EACH ROW
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không được xóa đơn đặt phòng, hãy hủy đơn để giữ lịch sử.'$$

-- TV3: số khách khai báo không vượt số khách của phòng.
CREATE TRIGGER trg_LuuTruKhach_KiemTra BEFORE INSERT ON LUU_TRU_KHACH
FOR EACH ROW
BEGIN
  DECLARE v_SoKhach, v_DaCo INT;
  DECLARE v_TrangThai VARCHAR(20);
  SELECT ct.SoKhach, dp.TrangThai INTO v_SoKhach, v_TrangThai
  FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
  WHERE ct.MaCTDP = NEW.MaCTDP FOR UPDATE OF ct;
  SELECT COUNT(*) INTO v_DaCo FROM LUU_TRU_KHACH WHERE MaCTDP = NEW.MaCTDP;
  IF v_TrangThai NOT IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_LUU_TRU') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Đơn đã kết thúc, không thể thêm khách lưu trú.';
  END IF;
  IF v_DaCo >= v_SoKhach THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phòng đã khai báo đủ số khách.';
  END IF;
END$$

-- TV3 + TV4: nhận/trả phòng -> cập nhật trạng thái phòng, sau trả phòng chuyển "Cần dọn".
CREATE TRIGGER trg_CTDatPhong_CapNhatPhong AFTER UPDATE ON CT_DAT_PHONG
FOR EACH ROW
BEGIN
  IF OLD.ThoiDiemCheckIn IS NULL AND NEW.ThoiDiemCheckIn IS NOT NULL THEN
    UPDATE PHONG SET TrangThaiSuDung = 'DANG_SU_DUNG' WHERE MaPhong = NEW.MaPhong;
  END IF;
  IF OLD.ThoiDiemCheckOut IS NULL AND NEW.ThoiDiemCheckOut IS NOT NULL THEN
    UPDATE PHONG SET TrangThaiSuDung = 'TRONG', TrangThaiVeSinh = 'CAN_DON' WHERE MaPhong = NEW.MaPhong;
  END IF;
END$$

-- TV4: chỉ thêm dịch vụ khi phòng đang lưu trú; chốt đơn giá.
CREATE TRIGGER trg_SuDungDV_KiemTra BEFORE INSERT ON SU_DUNG_DV
FOR EACH ROW
BEGIN
  DECLARE v_Gia DECIMAL(12,0);
  DECLARE v_TrangThai VARCHAR(20);
  IF NOT EXISTS (SELECT 1 FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
                 WHERE ct.MaCTDP = NEW.MaCTDP AND dp.TrangThai = 'DANG_LUU_TRU'
                   AND ct.ThoiDiemCheckIn IS NOT NULL AND ct.ThoiDiemCheckOut IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ thêm được dịch vụ khi phòng đang lưu trú.';
  END IF;
  SELECT DonGia, TrangThai INTO v_Gia, v_TrangThai FROM DICH_VU WHERE MaDV = NEW.MaDV;
  IF v_TrangThai = 'NGUNG_BAN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Dịch vụ này đã ngừng bán.';
  END IF;
  SET NEW.DonGia = COALESCE(NEW.DonGia, v_Gia);
END$$

-- TV4: có giao dịch mới -> cập nhật trạng thái hóa đơn.
CREATE TRIGGER trg_ThanhToan_CapNhatHoaDon AFTER INSERT ON THANH_TOAN
FOR EACH ROW
BEGIN
  UPDATE HOA_DON
  SET TrangThai = IF(TongTien <= fn_DaThu(NEW.MaDP), 'DA_THANH_TOAN', 'CHUA_THANH_TOAN')
  WHERE MaDP = NEW.MaDP;
END$$

-- TV5: tự ghi lịch sử khi tạo đơn và khi đổi trạng thái.
CREATE TRIGGER trg_DatPhong_LichSuThem AFTER INSERT ON DAT_PHONG
FOR EACH ROW
  INSERT INTO LICH_SU_DAT_PHONG(MaDP, MaNV, TrangThaiCu, TrangThaiMoi, ThoiDiem)
  VALUES (NEW.MaDP, NEW.MaNV, NULL, NEW.TrangThai, NOW())$$

CREATE TRIGGER trg_DatPhong_LichSuSua AFTER UPDATE ON DAT_PHONG
FOR EACH ROW
BEGIN
  IF NEW.TrangThai <> OLD.TrangThai THEN
    INSERT INTO LICH_SU_DAT_PHONG(MaDP, MaNV, TrangThaiCu, TrangThaiMoi, ThoiDiem)
    VALUES (NEW.MaDP, @MaNV_ThaoTac, OLD.TrangThai, NEW.TrangThai, NOW());
  END IF;
END$$

-- TV6: trạng thái dọn phòng -> trạng thái vệ sinh của phòng.
CREATE TRIGGER trg_VeSinh_CapNhatPhong AFTER UPDATE ON VE_SINH
FOR EACH ROW
BEGIN
  IF NEW.KetQua <> OLD.KetQua THEN
    UPDATE PHONG
    SET TrangThaiVeSinh = CASE NEW.KetQua
      WHEN 'DANG_DON' THEN 'DANG_DON' WHEN 'DAT' THEN 'SACH' ELSE 'CAN_DON' END
    WHERE MaPhong = NEW.MaPhong;
  END IF;
END$$

-- TV6: phiếu bảo trì bắt đầu xử lý -> khóa phòng; đóng phiếu -> mở phòng và yêu cầu dọn lại.
CREATE TRIGGER trg_BaoTri_ThemKhoaPhong AFTER INSERT ON BAO_TRI
FOR EACH ROW
BEGIN
  IF NEW.TrangThai = 'DANG_XU_LY' THEN
    UPDATE PHONG SET TrangThaiSuDung = 'BAO_TRI' WHERE MaPhong = NEW.MaPhong;
  END IF;
END$$

CREATE TRIGGER trg_BaoTri_CapNhatPhong AFTER UPDATE ON BAO_TRI
FOR EACH ROW
BEGIN
  IF NEW.TrangThai = 'DANG_XU_LY' AND OLD.TrangThai <> 'DANG_XU_LY' THEN
    UPDATE PHONG SET TrangThaiSuDung = 'BAO_TRI' WHERE MaPhong = NEW.MaPhong;
  ELSEIF OLD.TrangThai = 'DANG_XU_LY' AND NEW.TrangThai IN ('HOAN_TAT','HUY') THEN
    UPDATE PHONG
    SET TrangThaiSuDung = 'TRONG', TrangThaiVeSinh = IF(TrangThaiVeSinh = 'SACH', 'CAN_DON', TrangThaiVeSinh)
    WHERE MaPhong = NEW.MaPhong AND TrangThaiSuDung = 'BAO_TRI';
  END IF;
END$$
DELIMITER ;
