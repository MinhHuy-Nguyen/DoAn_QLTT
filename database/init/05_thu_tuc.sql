-- =====================================================================
-- 05. THỦ TỤC LƯU TRỮ (STORED PROCEDURE), CON TRỎ (CURSOR), SỰ KIỆN (EVENT)
-- Thủ tục ghi dữ liệu đều chạy trong transaction: có lỗi thì ROLLBACK và báo lại lỗi.
-- Dòng đơn/phòng được khóa (FOR UPDATE) TRƯỚC khi đọc để hai người thao tác không giẫm nhau.
-- =====================================================================
SET NAMES utf8mb4;
USE qlks;
DELIMITER $$

-- ===================== TV1: KHÁCH HÀNG =====================
CREATE PROCEDURE sp_ThemKhachHang(
  IN p_HoTen VARCHAR(100), IN p_CCCD VARCHAR(20), IN p_SDT VARCHAR(20),
  IN p_Email VARCHAR(120), IN p_QuocTich VARCHAR(50), IN p_NgaySinh DATE)
BEGIN
  IF EXISTS (SELECT 1 FROM KHACH_HANG WHERE CCCD_HoChieu = p_CCCD) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Số CCCD/hộ chiếu này đã có trong hệ thống.';
  END IF;
  IF p_NgaySinh > CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày sinh không được ở tương lai.';
  END IF;
  INSERT INTO KHACH_HANG(HoTen, CCCD_HoChieu, SDT, Email, QuocTich, NgaySinh)
  VALUES (TRIM(p_HoTen), p_CCCD, p_SDT, NULLIF(p_Email, ''), COALESCE(NULLIF(p_QuocTich, ''), 'Việt Nam'), p_NgaySinh);
  SELECT LAST_INSERT_ID() AS MaKH;
END$$

CREATE PROCEDURE sp_TimKhachHang(IN p_TuKhoa VARCHAR(100), IN p_GioiHan INT, IN p_BoQua INT)
BEGIN
  DECLARE v_Tim VARCHAR(210);
  -- Vô hiệu hóa ký tự đại diện của LIKE trong từ khóa.
  SET v_Tim = CONCAT('%', REPLACE(REPLACE(REPLACE(COALESCE(p_TuKhoa, ''), '\\', '\\\\'), '%', '\\%'), '_', '\\_'), '%');
  SELECT kh.*, (SELECT COUNT(*) FROM DAT_PHONG dp WHERE dp.MaKH = kh.MaKH) AS SoDon,
         COUNT(*) OVER () AS TongSo
  FROM KHACH_HANG kh
  WHERE kh.HoTen LIKE v_Tim OR kh.CCCD_HoChieu LIKE v_Tim OR kh.SDT LIKE v_Tim
  ORDER BY kh.MaKH DESC
  LIMIT p_GioiHan OFFSET p_BoQua;
END$$

-- ===================== TV2: PHÒNG =====================
CREATE PROCEDURE sp_ThemPhong(IN p_SoPhong VARCHAR(10), IN p_Tang INT, IN p_MaLoai INT)
BEGIN
  IF EXISTS (SELECT 1 FROM PHONG WHERE SoPhong = p_SoPhong) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Số phòng đã tồn tại.';
  END IF;
  INSERT INTO PHONG(SoPhong, Tang, MaLoai) VALUES (p_SoPhong, p_Tang, p_MaLoai);
  SELECT LAST_INSERT_ID() AS MaPhong;
END$$

CREATE PROCEDURE sp_CapNhatGiaPhong(IN p_MaLoai INT, IN p_GiaMoi DECIMAL(12,0))
BEGIN
  IF p_GiaMoi IS NULL OR p_GiaMoi <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Giá phòng phải lớn hơn 0.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM LOAI_PHONG WHERE MaLoai = p_MaLoai) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy loại phòng.';
  END IF;
  -- Chỉ đổi giá niêm yết; đơn cũ giữ DonGia đã chốt trong CT_DAT_PHONG.
  UPDATE LOAI_PHONG SET GiaNiemYet = p_GiaMoi WHERE MaLoai = p_MaLoai;
END$$

CREATE PROCEDURE sp_DanhSachPhongTrong(IN p_Nhan DATE, IN p_Tra DATE, IN p_MaLoai INT)
BEGIN
  IF p_Tra <= p_Nhan THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày trả phải sau ngày nhận.';
  END IF;
  SELECT p.MaPhong, p.SoPhong, p.Tang, p.TrangThaiSuDung, p.TrangThaiVeSinh,
         lp.MaLoai, lp.TenLoai, lp.SucChua, lp.SoGiuong, lp.GiaNiemYet
  FROM PHONG p JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai
  WHERE (p_MaLoai IS NULL OR p.MaLoai = p_MaLoai)
    AND fn_KiemTraPhongTrong(p.MaPhong, p_Nhan, p_Tra, NULL) = 1
  ORDER BY lp.GiaNiemYet, p.SoPhong;
END$$

-- ===================== TV3: ĐẶT PHÒNG =====================
-- p_DanhSachPhong: JSON [{"MaPhong":1,"SoKhach":2}, ...]
CREATE PROCEDURE sp_DatPhong(
  IN p_MaKH INT, IN p_MaNV INT, IN p_Nhan DATE, IN p_Tra DATE, IN p_DanhSachPhong JSON)
BEGIN
  DECLARE v_MaDP, v_SoPhong, v_TonTai INT;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  IF p_Nhan < CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày nhận không được ở quá khứ.';
  END IF;
  IF p_Tra <= p_Nhan THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày trả phải sau ngày nhận.';
  END IF;
  SET v_SoPhong = COALESCE(JSON_LENGTH(p_DanhSachPhong), 0);
  IF v_SoPhong = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Đơn phải có ít nhất một phòng.';
  END IF;

  START TRANSACTION;
  -- Khóa các phòng trước khi kiểm tra, đơn đến sau phải chờ đơn đến trước ghi xong.
  SELECT COUNT(*) INTO v_TonTai FROM PHONG
  WHERE MaPhong IN (SELECT j.MaPhong FROM JSON_TABLE(p_DanhSachPhong, '$[*]' COLUMNS (MaPhong INT PATH '$.MaPhong')) j)
  FOR UPDATE;
  IF v_TonTai <> v_SoPhong THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Danh sách phòng bị trùng hoặc có phòng không tồn tại.';
  END IF;

  INSERT INTO DAT_PHONG(MaKH, MaNV, NgayNhanDuKien, NgayTraDuKien) VALUES (p_MaKH, p_MaNV, p_Nhan, p_Tra);
  SET v_MaDP = LAST_INSERT_ID();
  -- DonGia để NULL: trigger trg_CTDatPhong_ChongTrung chốt giá niêm yết hiện tại.
  INSERT INTO CT_DAT_PHONG(MaDP, MaPhong, DonGia, SoKhach)
  SELECT v_MaDP, j.MaPhong, NULL, j.SoKhach
  FROM JSON_TABLE(p_DanhSachPhong, '$[*]' COLUMNS (MaPhong INT PATH '$.MaPhong', SoKhach INT PATH '$.SoKhach')) j;
  COMMIT;
  SELECT v_MaDP AS MaDP;
END$$

CREATE PROCEDURE sp_XacNhanDatPhong(IN p_MaDP INT, IN p_MaNV INT)
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_ThongBao VARCHAR(128);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThai) INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP FOR UPDATE;
  IF v_TrangThai IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt phòng.';
  END IF;
  IF v_TrangThai <> 'CHO_XAC_NHAN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ xác nhận được đơn đang chờ xác nhận.';
  END IF;
  IF fn_DaThu(p_MaDP) < fn_CocToiThieu(p_MaDP) THEN
    SET v_ThongBao = CONCAT('Cần thu cọc tối thiểu 30% (', FORMAT(fn_CocToiThieu(p_MaDP), 0, 'vi_VN'), ' đ) trước khi xác nhận.');
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_ThongBao;
  END IF;
  SET @MaNV_ThaoTac = p_MaNV;
  UPDATE DAT_PHONG SET TrangThai = 'DA_XAC_NHAN' WHERE MaDP = p_MaDP;
  COMMIT;
  SET @MaNV_ThaoTac = NULL;
END$$

-- Đổi ngày đơn chưa nhận phòng, hoặc gia hạn ngày trả khi khách đang ở.
CREATE PROCEDURE sp_DoiNgayDatPhong(IN p_MaDP INT, IN p_Nhan DATE, IN p_Tra DATE)
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_NhanCu DATE;
  DECLARE v_SoPhong INT;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThai) INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP FOR UPDATE;
  IF v_TrangThai IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt phòng.';
  END IF;
  SELECT COUNT(*) INTO v_SoPhong
  FROM CT_DAT_PHONG ct JOIN PHONG p ON p.MaPhong = ct.MaPhong WHERE ct.MaDP = p_MaDP FOR UPDATE;
  SELECT NgayNhanDuKien INTO v_NhanCu FROM DAT_PHONG WHERE MaDP = p_MaDP;
  IF p_Tra <= p_Nhan THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày trả phải sau ngày nhận.';
  END IF;
  IF v_TrangThai = 'DANG_LUU_TRU' THEN
    IF p_Nhan <> v_NhanCu OR p_Tra < CURDATE() THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khách đang ở: chỉ đổi được ngày trả, từ hôm nay trở đi.';
    END IF;
  ELSEIF v_TrangThai IN ('CHO_XAC_NHAN','DA_XAC_NHAN') THEN
    IF p_Nhan < CURDATE() THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày nhận không được ở quá khứ.';
    END IF;
  ELSE
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Đơn đã kết thúc, không thể đổi ngày.';
  END IF;
  UPDATE DAT_PHONG SET NgayNhanDuKien = p_Nhan, NgayTraDuKien = p_Tra WHERE MaDP = p_MaDP;
  -- Hóa đơn đã lập không còn đúng: chờ lập lại, không tính vào doanh thu.
  UPDATE HOA_DON SET TrangThai = 'CHUA_THANH_TOAN' WHERE MaDP = p_MaDP;
  COMMIT;
END$$

CREATE PROCEDURE sp_CheckIn(IN p_MaDP INT, IN p_MaNV INT)
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_Nhan, v_Tra DATE;
  DECLARE v_PhongLoi VARCHAR(80);
  DECLARE v_ThongBao VARCHAR(128);
  DECLARE v_MaKH, v_CTDau INT;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThai) INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP FOR UPDATE;
  IF v_TrangThai IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt phòng.';
  END IF;
  SELECT NgayNhanDuKien, NgayTraDuKien, MaKH INTO v_Nhan, v_Tra, v_MaKH FROM DAT_PHONG WHERE MaDP = p_MaDP;
  IF v_TrangThai <> 'DA_XAC_NHAN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ đơn đã xác nhận mới được nhận phòng.';
  END IF;
  -- Khách đến sau nửa đêm vẫn nhận được phòng, đến 12:00 ngày trả.
  IF CURDATE() < v_Nhan OR NOW() >= TIMESTAMP(v_Tra, '12:00:00') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hôm nay không nằm trong thời gian lưu trú của đơn. Hãy đổi ngày trước.';
  END IF;
  SELECT GROUP_CONCAT(p.SoPhong ORDER BY p.SoPhong SEPARATOR ', ') INTO v_PhongLoi
  FROM CT_DAT_PHONG ct JOIN PHONG p ON p.MaPhong = ct.MaPhong
  WHERE ct.MaDP = p_MaDP AND (p.TrangThaiSuDung <> 'TRONG' OR p.TrangThaiVeSinh <> 'SACH')
  FOR UPDATE;
  IF v_PhongLoi IS NOT NULL THEN
    SET v_ThongBao = CONCAT('Phòng chưa sẵn sàng (chưa sạch, có khách hoặc bảo trì): ', LEFT(v_PhongLoi, 60));
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_ThongBao;
  END IF;
  -- Chưa khai báo ai thì mặc định khách đứng tên đơn ở phòng đầu tiên.
  IF NOT EXISTS (SELECT 1 FROM LUU_TRU_KHACH lt JOIN CT_DAT_PHONG ct ON ct.MaCTDP = lt.MaCTDP WHERE ct.MaDP = p_MaDP) THEN
    SELECT MIN(MaCTDP) INTO v_CTDau FROM CT_DAT_PHONG WHERE MaDP = p_MaDP;
    INSERT INTO LUU_TRU_KHACH(MaCTDP, MaKH) VALUES (v_CTDau, v_MaKH);
  END IF;
  SET @MaNV_ThaoTac = p_MaNV;
  UPDATE CT_DAT_PHONG SET ThoiDiemCheckIn = NOW() WHERE MaDP = p_MaDP;
  UPDATE DAT_PHONG SET TrangThai = 'DANG_LUU_TRU' WHERE MaDP = p_MaDP;
  COMMIT;
  SET @MaNV_ThaoTac = NULL;
END$$

CREATE PROCEDURE sp_ThemKhachLuuTru(IN p_MaCTDP INT, IN p_MaKH INT)
  INSERT INTO LUU_TRU_KHACH(MaCTDP, MaKH) VALUES (p_MaCTDP, p_MaKH)$$

CREATE PROCEDURE sp_XoaKhachLuuTru(IN p_MaCTDP INT, IN p_MaKH INT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
                 WHERE ct.MaCTDP = p_MaCTDP AND dp.TrangThai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_LUU_TRU')) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Đơn đã kết thúc, không thể sửa danh sách khách.';
  END IF;
  DELETE FROM LUU_TRU_KHACH WHERE MaCTDP = p_MaCTDP AND MaKH = p_MaKH;
END$$

-- Thủ tục nội bộ, dùng chung cho hủy đơn và khách không đến. Bên gọi đã mở transaction và khóa đơn.
CREATE PROCEDURE sp_KetThucDonHuy(
  IN p_MaDP INT, IN p_MaNV INT, IN p_TrangThaiMoi VARCHAR(20), IN p_LyDo VARCHAR(255), IN p_PhiHuy DECIMAL(12,0))
BEGIN
  DECLARE v_MaNV INT;
  DECLARE v_HoanLai DECIMAL(12,0);
  SELECT COALESCE(p_MaNV, MaNV) INTO v_MaNV FROM DAT_PHONG WHERE MaDP = p_MaDP;
  INSERT INTO HUY_PHONG(MaDP, MaNV, LyDo, PhiHuy) VALUES (p_MaDP, v_MaNV, p_LyDo, p_PhiHuy);
  SET v_HoanLai = fn_DaThu(p_MaDP) - p_PhiHuy;
  IF v_HoanLai > 0 THEN
    INSERT INTO THANH_TOAN(MaDP, MaNV, LoaiGiaoDich, SoTien, PhuongThuc)
    VALUES (p_MaDP, v_MaNV, 'HOAN', v_HoanLai, 'CHUYEN_KHOAN');
  END IF;
  SET @MaNV_ThaoTac = p_MaNV;
  UPDATE DAT_PHONG SET TrangThai = p_TrangThaiMoi WHERE MaDP = p_MaDP;
  SET @MaNV_ThaoTac = NULL;
END$$

CREATE PROCEDURE sp_HuyDatPhong(IN p_MaDP INT, IN p_MaNV INT, IN p_LyDo VARCHAR(255))
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_Phi DECIMAL(12,0);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThai) INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP FOR UPDATE;
  IF v_TrangThai IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt phòng.';
  END IF;
  IF v_TrangThai NOT IN ('CHO_XAC_NHAN','DA_XAC_NHAN') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ hủy được đơn chưa nhận phòng.';
  END IF;
  SET v_Phi = fn_TinhPhiHuy(p_MaDP, NOW());
  CALL sp_KetThucDonHuy(p_MaDP, p_MaNV, 'DA_HUY', p_LyDo, v_Phi);
  COMMIT;
  SELECT v_Phi AS PhiHuy, fn_ConPhaiTra(p_MaDP) AS ConPhaiTra;
END$$

-- CURSOR 1: duyệt các đơn mà đến 12:00 hôm sau ngày nhận khách vẫn không tới.
--   Đã xác nhận  -> KHONG_DEN, thu phí theo fn_TinhPhiHuy (1 đêm).
--   Chờ xác nhận -> DA_HUY, miễn phí, hoàn toàn bộ tiền đã thu.
CREATE PROCEDURE sp_XuLyDonQuaHan(IN p_MaNV INT)
BEGIN
  DECLARE v_Het BOOLEAN DEFAULT FALSE;
  DECLARE v_MaDP, v_SoDon INT DEFAULT 0;
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE cur_Don CURSOR FOR
    SELECT MaDP, TrangThai FROM DAT_PHONG
    WHERE TrangThai IN ('CHO_XAC_NHAN','DA_XAC_NHAN') AND NOW() >= TIMESTAMP(NgayNhanDuKien + INTERVAL 1 DAY, '12:00:00')
    ORDER BY MaDP FOR UPDATE;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_Het = TRUE;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  OPEN cur_Don;
  lap: LOOP
    FETCH cur_Don INTO v_MaDP, v_TrangThai;
    IF v_Het THEN LEAVE lap; END IF;
    IF v_TrangThai = 'DA_XAC_NHAN' THEN
      CALL sp_KetThucDonHuy(v_MaDP, p_MaNV, 'KHONG_DEN', 'Khách không đến', fn_TinhPhiHuy(v_MaDP, NOW()));
    ELSE
      CALL sp_KetThucDonHuy(v_MaDP, p_MaNV, 'DA_HUY', 'Quá ngày nhận mà đơn chưa được xác nhận', 0);
    END IF;
    SET v_SoDon = v_SoDon + 1;
  END LOOP;
  CLOSE cur_Don;
  COMMIT;
  SELECT v_SoDon AS SoDonDaXuLy;
END$$

-- ===================== TV4: DỊCH VỤ, HÓA ĐƠN, THANH TOÁN, CHECK-OUT =====================
CREATE PROCEDURE sp_ThemDichVu(IN p_MaCTDP INT, IN p_MaDV INT, IN p_SoLuong INT, IN p_MaNV INT)
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  -- Khóa đơn để không thêm dịch vụ đúng lúc đơn đang trả phòng.
  SELECT dp.TrangThai INTO v_TrangThai
  FROM DAT_PHONG dp JOIN CT_DAT_PHONG ct ON ct.MaDP = dp.MaDP
  WHERE ct.MaCTDP = p_MaCTDP FOR UPDATE OF dp;
  INSERT INTO SU_DUNG_DV(MaCTDP, MaDV, MaNV, SoLuong, DonGia) VALUES (p_MaCTDP, p_MaDV, p_MaNV, p_SoLuong, NULL);
  -- Hóa đơn đã lập không còn đúng: chờ lập lại, không tính vào doanh thu.
  UPDATE HOA_DON SET TrangThai = 'CHUA_THANH_TOAN'
  WHERE MaDP = (SELECT MaDP FROM CT_DAT_PHONG WHERE MaCTDP = p_MaCTDP);
  COMMIT;
END$$

-- Lập mới hoặc lập lại hóa đơn khi khách đang ở (thêm dịch vụ, trả muộn...).
CREATE PROCEDURE sp_LapHoaDon(IN p_MaDP INT, IN p_MaNV INT, IN p_GiamGia DECIMAL(12,0))
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_Phong, v_DichVu, v_PhuThu, v_Tong DECIMAL(12,0);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThai) INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP FOR UPDATE;
  IF v_TrangThai IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt phòng.';
  END IF;
  IF v_TrangThai <> 'DANG_LUU_TRU' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ lập hóa đơn khi khách đang lưu trú.';
  END IF;
  SET p_GiamGia = COALESCE(p_GiamGia, 0);
  SET v_Phong = fn_TinhTienPhong(p_MaDP);
  SET v_DichVu = fn_TinhTienDichVu(p_MaDP);
  SET v_PhuThu = fn_TinhPhuThu(p_MaDP, NOW());
  SET v_Tong = v_Phong + v_DichVu + v_PhuThu - p_GiamGia;
  IF p_GiamGia < 0 OR v_Tong < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Giảm giá phải từ 0 đến tổng tiền trước giảm.';
  END IF;
  INSERT INTO HOA_DON(MaDP, MaNV, TienPhong, TienDichVu, PhuThu, GiamGia, TongTien, TrangThai)
  VALUES (p_MaDP, p_MaNV, v_Phong, v_DichVu, v_PhuThu, p_GiamGia, v_Tong,
          IF(v_Tong <= fn_DaThu(p_MaDP), 'DA_THANH_TOAN', 'CHUA_THANH_TOAN')) AS moi
  ON DUPLICATE KEY UPDATE MaNV = moi.MaNV, NgayLap = NOW(), TienPhong = moi.TienPhong, TienDichVu = moi.TienDichVu,
    PhuThu = moi.PhuThu, GiamGia = moi.GiamGia, TongTien = moi.TongTien, TrangThai = moi.TrangThai;
  COMMIT;
  SELECT * FROM HOA_DON WHERE MaDP = p_MaDP;
END$$

CREATE PROCEDURE sp_ThanhToan(
  IN p_MaDP INT, IN p_MaNV INT, IN p_Loai VARCHAR(20), IN p_SoTien DECIMAL(12,0), IN p_PhuongThuc VARCHAR(20))
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_Con DECIMAL(12,0);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThai) INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP FOR UPDATE;
  IF v_TrangThai IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt phòng.';
  END IF;
  IF p_SoTien IS NULL OR p_SoTien <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Số tiền phải lớn hơn 0.';
  END IF;
  SET v_Con = fn_ConPhaiTra(p_MaDP);
  IF p_Loai = 'COC' THEN
    IF v_TrangThai NOT IN ('CHO_XAC_NHAN','DA_XAC_NHAN') THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ nhận cọc khi khách chưa nhận phòng.';
    ELSEIF p_SoTien > v_Con THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tiền cọc vượt quá tiền phòng dự kiến.';
    END IF;
  ELSEIF p_Loai = 'THANH_TOAN' THEN
    IF v_TrangThai NOT IN ('DA_HUY','KHONG_DEN') AND NOT EXISTS (SELECT 1 FROM HOA_DON WHERE MaDP = p_MaDP) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hãy lập hóa đơn trước khi thu tiền.';
    ELSEIF p_SoTien > v_Con THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Số tiền vượt quá số còn phải trả.';
    END IF;
  ELSEIF p_Loai = 'HOAN' THEN
    IF p_SoTien > -v_Con THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ được hoàn phần khách đã trả thừa.';
    END IF;
  END IF;
  INSERT INTO THANH_TOAN(MaDP, MaNV, LoaiGiaoDich, SoTien, PhuongThuc)
  VALUES (p_MaDP, p_MaNV, p_Loai, p_SoTien, p_PhuongThuc);
  COMMIT;
  SELECT fn_ConPhaiTra(p_MaDP) AS ConPhaiTra;
END$$

CREATE PROCEDURE sp_CheckOut(IN p_MaDP INT, IN p_MaNV INT)
BEGIN
  DECLARE v_TrangThai VARCHAR(20);
  DECLARE v_Tong, v_GiamGia, v_Con DECIMAL(12,0);
  DECLARE v_ThongBao VARCHAR(128);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThai) INTO v_TrangThai FROM DAT_PHONG WHERE MaDP = p_MaDP FOR UPDATE;
  IF v_TrangThai IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt phòng.';
  END IF;
  IF v_TrangThai <> 'DANG_LUU_TRU' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ trả phòng được khi khách đang lưu trú.';
  END IF;
  SELECT MAX(TongTien), MAX(GiamGia) INTO v_Tong, v_GiamGia FROM HOA_DON WHERE MaDP = p_MaDP;
  IF v_Tong IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chưa lập hóa đơn cho đơn này.';
  END IF;
  -- Hóa đơn cũ (đã thêm dịch vụ, gia hạn hoặc trả muộn sau khi lập) phải lập lại.
  IF v_Tong <> fn_TinhTienPhong(p_MaDP) + fn_TinhTienDichVu(p_MaDP) + fn_TinhPhuThu(p_MaDP, NOW()) - v_GiamGia THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chi phí đã thay đổi sau khi lập hóa đơn. Hãy lập lại hóa đơn.';
  END IF;
  SET v_Con = fn_ConPhaiTra(p_MaDP);
  IF v_Con <> 0 THEN
    SET v_ThongBao = CONCAT(IF(v_Con > 0, 'Hóa đơn chưa thanh toán đủ, còn thiếu ', 'Cần hoàn lại cho khách '),
                            FORMAT(ABS(v_Con), 0, 'vi_VN'), ' đ.');
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_ThongBao;
  END IF;
  SET @MaNV_ThaoTac = p_MaNV;
  -- Phòng đang dọn dở giữa kỳ ở thì đóng việc cũ, vì sau trả phòng phải dọn lại từ đầu.
  UPDATE VE_SINH vs JOIN CT_DAT_PHONG ct ON ct.MaPhong = vs.MaPhong
  SET vs.KetQua = 'KHONG_DAT', vs.KetThuc = NOW()
  WHERE ct.MaDP = p_MaDP AND vs.KetQua = 'DANG_DON';
  UPDATE CT_DAT_PHONG SET ThoiDiemCheckOut = NOW() WHERE MaDP = p_MaDP;
  UPDATE DAT_PHONG SET TrangThai = 'DA_TRA_PHONG' WHERE MaDP = p_MaDP;
  COMMIT;
  SET @MaNV_ThaoTac = NULL;
END$$

-- ===================== TV5: BÁO CÁO =====================
CREATE PROCEDURE sp_BaoCaoDoanhThu(IN p_TuNgay DATE, IN p_DenNgay DATE)
BEGIN
  SELECT DATE(NgayLap) AS Ngay, COUNT(*) AS SoHoaDon, SUM(TienPhong) AS TienPhong, SUM(TienDichVu) AS TienDichVu,
         SUM(PhuThu) AS PhuThu, SUM(GiamGia) AS GiamGia, SUM(TongTien) AS DoanhThu
  FROM HOA_DON
  WHERE TrangThai = 'DA_THANH_TOAN' AND NgayLap >= p_TuNgay AND NgayLap < p_DenNgay + INTERVAL 1 DAY
  GROUP BY DATE(NgayLap) ORDER BY Ngay;
END$$

CREATE PROCEDURE sp_BaoCaoLoaiPhong(IN p_TuNgay DATE, IN p_DenNgay DATE)
BEGIN
  SELECT lp.MaLoai, lp.TenLoai, COUNT(t.MaCTDP) AS SoLuotThue,
         COALESCE(SUM(t.SoDem), 0) AS SoDem, COALESCE(SUM(t.SoDem * t.DonGia), 0) AS TienPhong
  FROM LOAI_PHONG lp
  LEFT JOIN (
    SELECT ct.MaCTDP, ct.DonGia, p.MaLoai, fn_SoDem(dp.NgayNhanDuKien, dp.NgayTraDuKien) AS SoDem
    FROM HOA_DON hd JOIN DAT_PHONG dp ON dp.MaDP = hd.MaDP
    JOIN CT_DAT_PHONG ct ON ct.MaDP = dp.MaDP JOIN PHONG p ON p.MaPhong = ct.MaPhong
    WHERE hd.TrangThai = 'DA_THANH_TOAN' AND hd.NgayLap >= p_TuNgay AND hd.NgayLap < p_DenNgay + INTERVAL 1 DAY
  ) t ON t.MaLoai = lp.MaLoai
  GROUP BY lp.MaLoai, lp.TenLoai ORDER BY TienPhong DESC;
END$$

CREATE PROCEDURE sp_BaoCaoDichVu(IN p_TuNgay DATE, IN p_DenNgay DATE)
BEGIN
  SELECT dv.MaDV, dv.TenDV, dv.DonViTinh, COUNT(*) AS SoLuot, SUM(sd.SoLuong) AS SoLuong,
         SUM(sd.SoLuong * sd.DonGia) AS DoanhThu
  FROM HOA_DON hd
  JOIN CT_DAT_PHONG ct ON ct.MaDP = hd.MaDP
  JOIN SU_DUNG_DV sd ON sd.MaCTDP = ct.MaCTDP
  JOIN DICH_VU dv ON dv.MaDV = sd.MaDV
  WHERE hd.TrangThai = 'DA_THANH_TOAN' AND hd.NgayLap >= p_TuNgay AND hd.NgayLap < p_DenNgay + INTERVAL 1 DAY
  GROUP BY dv.MaDV, dv.TenDV, dv.DonViTinh ORDER BY DoanhThu DESC;
END$$

-- Công suất = số phòng có khách trong đêm / tổng số phòng, theo từng ngày trong kỳ (tối đa 366 ngày).
CREATE PROCEDURE sp_BaoCaoCongSuat(IN p_TuNgay DATE, IN p_DenNgay DATE)
BEGIN
  IF DATEDIFF(p_DenNgay, p_TuNgay) NOT BETWEEN 0 AND 366 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khoảng ngày báo cáo phải từ 1 đến 367 ngày.';
  END IF;
  WITH RECURSIVE ngay AS (
    SELECT p_TuNgay AS Ngay UNION ALL
    SELECT Ngay + INTERVAL 1 DAY FROM ngay WHERE Ngay < p_DenNgay)
  SELECT n.Ngay, (SELECT COUNT(*) FROM PHONG) AS TongPhong, COUNT(o.MaCTDP) AS PhongCoKhach,
         ROUND(100 * COUNT(o.MaCTDP) / (SELECT COUNT(*) FROM PHONG), 1) AS CongSuat
  FROM ngay n
  LEFT JOIN (SELECT ct.MaCTDP, dp.NgayNhanDuKien, dp.NgayTraDuKien
             FROM CT_DAT_PHONG ct JOIN DAT_PHONG dp ON dp.MaDP = ct.MaDP
             WHERE dp.TrangThai IN ('DANG_LUU_TRU','DA_TRA_PHONG')) o
         ON n.Ngay >= o.NgayNhanDuKien AND n.Ngay < o.NgayTraDuKien
  GROUP BY n.Ngay ORDER BY n.Ngay;
END$$

-- Tỷ lệ hủy theo tháng của ngày nhận dự kiến.
CREATE PROCEDURE sp_BaoCaoTyLeHuy(IN p_TuNgay DATE, IN p_DenNgay DATE)
BEGIN
  SELECT DATE_FORMAT(dp.NgayNhanDuKien, '%Y-%m') AS Thang, COUNT(*) AS TongDon,
         SUM(dp.TrangThai = 'DA_HUY') AS SoDonHuy, SUM(dp.TrangThai = 'KHONG_DEN') AS SoKhongDen,
         ROUND(100 * SUM(dp.TrangThai IN ('DA_HUY','KHONG_DEN')) / COUNT(*), 1) AS TyLe,
         COALESCE(SUM(hp.PhiHuy), 0) AS TongPhiHuy
  FROM DAT_PHONG dp LEFT JOIN HUY_PHONG hp ON hp.MaDP = dp.MaDP
  WHERE dp.NgayNhanDuKien BETWEEN p_TuNgay AND p_DenNgay
  GROUP BY Thang ORDER BY Thang;
END$$

-- ===================== TV6: VỆ SINH, BẢO TRÌ =====================
CREATE PROCEDURE sp_BaoCanDon(IN p_MaPhong INT)
BEGIN
  UPDATE PHONG SET TrangThaiVeSinh = 'CAN_DON' WHERE MaPhong = p_MaPhong AND TrangThaiVeSinh = 'SACH';
  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phòng đang chờ dọn hoặc đang được dọn.';
  END IF;
END$$

-- Phân công dọn phòng; nếu phiếu cũ chưa bắt đầu thì đổi người.
CREATE PROCEDURE sp_PhanCongVeSinh(IN p_MaPhong INT, IN p_MaNV INT)
BEGIN
  DECLARE v_VeSinh VARCHAR(20);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThaiVeSinh) INTO v_VeSinh FROM PHONG WHERE MaPhong = p_MaPhong FOR UPDATE;
  IF v_VeSinh IS NULL OR v_VeSinh <> 'CAN_DON' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ phân công được phòng đang cần dọn.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM NHAN_VIEN WHERE MaNV = p_MaNV AND ChucVu = 'BUONG_PHONG' AND TrangThai = 'DANG_LAM') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Người được phân công phải là nhân viên buồng phòng đang làm việc.';
  END IF;
  IF EXISTS (SELECT 1 FROM VE_SINH WHERE MaPhong = p_MaPhong AND KetQua = 'CHO_DON') THEN
    UPDATE VE_SINH SET MaNV = p_MaNV WHERE MaPhong = p_MaPhong AND KetQua = 'CHO_DON';
  ELSE
    INSERT INTO VE_SINH(MaPhong, MaNV) VALUES (p_MaPhong, p_MaNV);
  END IF;
  COMMIT;
END$$

-- CHO_DON -> DANG_DON -> DAT (sạch) hoặc KHONG_DAT (phòng quay lại Cần dọn).
CREATE PROCEDURE sp_CapNhatVeSinh(IN p_MaVS INT, IN p_KetQua VARCHAR(20))
BEGIN
  DECLARE v_Cu VARCHAR(20);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(KetQua) INTO v_Cu FROM VE_SINH WHERE MaVS = p_MaVS FOR UPDATE;
  IF v_Cu = 'CHO_DON' AND p_KetQua = 'DANG_DON' THEN
    UPDATE VE_SINH SET KetQua = 'DANG_DON', BatDau = NOW() WHERE MaVS = p_MaVS;
  ELSEIF v_Cu = 'DANG_DON' AND p_KetQua IN ('DAT','KHONG_DAT') THEN
    UPDATE VE_SINH SET KetQua = p_KetQua, KetThuc = NOW() WHERE MaVS = p_MaVS;
  ELSE
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phải theo thứ tự: chờ dọn, đang dọn, rồi đạt hoặc không đạt.';
  END IF;
  COMMIT;
END$$

-- CURSOR 2: tự phân công từng phòng cần dọn cho nhân viên đang có ít việc nhất.
CREATE PROCEDURE sp_TuDongPhanCongVeSinh()
BEGIN
  DECLARE v_Het BOOLEAN DEFAULT FALSE;
  DECLARE v_MaPhong, v_MaNV INT;
  DECLARE v_So INT DEFAULT 0;
  DECLARE cur_Phong CURSOR FOR
    SELECT p.MaPhong FROM PHONG p
    WHERE p.TrangThaiVeSinh = 'CAN_DON'
      AND NOT EXISTS (SELECT 1 FROM VE_SINH vs WHERE vs.MaPhong = p.MaPhong AND vs.KetQua = 'CHO_DON')
    ORDER BY p.Tang, p.SoPhong FOR UPDATE;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_Het = TRUE;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  IF NOT EXISTS (SELECT 1 FROM NHAN_VIEN WHERE ChucVu = 'BUONG_PHONG' AND TrangThai = 'DANG_LAM') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không có nhân viên buồng phòng đang làm việc.';
  END IF;
  START TRANSACTION;
  OPEN cur_Phong;
  lap: LOOP
    FETCH cur_Phong INTO v_MaPhong;
    IF v_Het THEN LEAVE lap; END IF;
    SELECT nv.MaNV INTO v_MaNV
    FROM NHAN_VIEN nv LEFT JOIN VE_SINH vs ON vs.MaNV = nv.MaNV AND vs.KetQua IN ('CHO_DON','DANG_DON')
    WHERE nv.ChucVu = 'BUONG_PHONG' AND nv.TrangThai = 'DANG_LAM'
    GROUP BY nv.MaNV ORDER BY COUNT(vs.MaVS), nv.MaNV LIMIT 1;
    INSERT INTO VE_SINH(MaPhong, MaNV) VALUES (v_MaPhong, v_MaNV);
    SET v_So = v_So + 1;
  END LOOP;
  CLOSE cur_Phong;
  COMMIT;
  SELECT v_So AS SoPhongDaPhanCong;
END$$

CREATE PROCEDURE sp_TaoPhieuBaoTri(
  IN p_MaPhong INT, IN p_MaNV INT, IN p_TuNgay DATE, IN p_DenNgay DATE, IN p_NoiDung VARCHAR(255), IN p_ChiPhi DECIMAL(12,0))
BEGIN
  DECLARE v_SuDung VARCHAR(20);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @MaNV_ThaoTac = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SELECT MAX(TrangThaiSuDung) INTO v_SuDung FROM PHONG WHERE MaPhong = p_MaPhong FOR UPDATE;
  IF v_SuDung IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy phòng.';
  END IF;
  IF p_DenNgay < p_TuNgay OR p_TuNgay < CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày bảo trì phải từ hôm nay và ngày kết thúc không trước ngày bắt đầu.';
  END IF;
  IF fn_KiemTraPhongTrong(p_MaPhong, p_TuNgay, p_DenNgay + INTERVAL 1 DAY, NULL) = 0
     OR (p_TuNgay = CURDATE() AND v_SuDung = 'DANG_SU_DUNG') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phòng có khách, có đơn đặt hoặc đã có phiếu bảo trì trong thời gian này.';
  END IF;
  INSERT INTO BAO_TRI(MaPhong, MaNV, TuNgay, DenNgay, NoiDung, ChiPhi, TrangThai)
  VALUES (p_MaPhong, p_MaNV, p_TuNgay, p_DenNgay, p_NoiDung, COALESCE(p_ChiPhi, 0),
          IF(p_TuNgay = CURDATE(), 'DANG_XU_LY', 'CHO_XU_LY'));
  COMMIT;
END$$

CREATE PROCEDURE sp_HoanTatBaoTri(IN p_MaBT INT, IN p_ChiPhi DECIMAL(12,0))
BEGIN
  UPDATE BAO_TRI SET TrangThai = 'HOAN_TAT', ChiPhi = COALESCE(p_ChiPhi, ChiPhi)
  WHERE MaBT = p_MaBT AND TrangThai = 'DANG_XU_LY';
  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chỉ hoàn tất được phiếu đang xử lý.';
  END IF;
END$$

CREATE PROCEDURE sp_HuyBaoTri(IN p_MaBT INT)
BEGIN
  UPDATE BAO_TRI SET TrangThai = 'HUY' WHERE MaBT = p_MaBT AND TrangThai IN ('CHO_XU_LY','DANG_XU_LY');
  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phiếu bảo trì đã đóng.';
  END IF;
END$$

-- CURSOR 3: đến lịch bảo trì thì khóa phòng (bỏ qua phòng còn khách, lần chạy sau xử lý tiếp).
CREATE PROCEDURE sp_KhoaPhongDenLichBaoTri()
BEGIN
  DECLARE v_Het BOOLEAN DEFAULT FALSE;
  DECLARE v_MaBT INT;
  DECLARE v_So INT DEFAULT 0;
  DECLARE cur_BaoTri CURSOR FOR
    SELECT bt.MaBT FROM BAO_TRI bt JOIN PHONG p ON p.MaPhong = bt.MaPhong
    WHERE bt.TrangThai = 'CHO_XU_LY' AND bt.TuNgay <= CURDATE() AND p.TrangThaiSuDung = 'TRONG';
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_Het = TRUE;
  OPEN cur_BaoTri;
  lap: LOOP
    FETCH cur_BaoTri INTO v_MaBT;
    IF v_Het THEN LEAVE lap; END IF;
    UPDATE BAO_TRI SET TrangThai = 'DANG_XU_LY' WHERE MaBT = v_MaBT AND TrangThai = 'CHO_XU_LY';
    SET v_So = v_So + 1;
  END LOOP;
  CLOSE cur_BaoTri;
  SELECT v_So AS SoPhongDaKhoa;
END$$

-- ===================== SỰ KIỆN CHẠY NỀN =====================
CREATE EVENT ev_XuLyDonQuaHan ON SCHEDULE EVERY 1 HOUR STARTS CURRENT_TIMESTAMP + INTERVAL 5 MINUTE
DO CALL sp_XuLyDonQuaHan(NULL)$$

CREATE EVENT ev_KhoaPhongBaoTri ON SCHEDULE EVERY 10 MINUTE STARTS CURRENT_TIMESTAMP + INTERVAL 5 MINUTE
DO CALL sp_KhoaPhongDenLichBaoTri()$$
DELIMITER ;
