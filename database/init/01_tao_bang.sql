-- =====================================================================
-- 01. TẠO CƠ SỞ DỮ LIỆU, BẢNG, KHÓA VÀ RÀNG BUỘC  (MySQL 8.4)
-- Quy ước: tên bảng CHU_HOA_GACH_DUOI, tên cột PascalCase,
--          mã trạng thái viết hoa không dấu, tiền kiểu DECIMAL(12,0) (VND).
-- =====================================================================
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS qlks CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE qlks;

-- ---------- TV1: Khách hàng, nhân viên, tài khoản ----------
CREATE TABLE KHACH_HANG (
  MaKH          INT AUTO_INCREMENT PRIMARY KEY,
  HoTen         VARCHAR(100) NOT NULL,
  CCCD_HoChieu  VARCHAR(20)  NOT NULL,
  SDT           VARCHAR(20)  NOT NULL,
  Email         VARCHAR(120) NULL,
  QuocTich      VARCHAR(50)  NOT NULL DEFAULT 'Việt Nam',
  NgaySinh      DATE NULL,
  CONSTRAINT UQ_KhachHang_CCCD UNIQUE (CCCD_HoChieu),
  CONSTRAINT CK_KhachHang_HoTen CHECK (CHAR_LENGTH(TRIM(HoTen)) > 0),
  CONSTRAINT CK_KhachHang_CCCD  CHECK (REGEXP_LIKE(CCCD_HoChieu, '^[A-Za-z0-9]{6,20}$')),
  CONSTRAINT CK_KhachHang_Email CHECK (Email IS NULL OR Email LIKE '%_@_%._%')
) ENGINE=InnoDB;

CREATE TABLE NHAN_VIEN (
  MaNV       INT AUTO_INCREMENT PRIMARY KEY,
  HoTen      VARCHAR(100) NOT NULL,
  ChucVu     VARCHAR(20)  NOT NULL,
  SDT        VARCHAR(20)  NOT NULL,
  Email      VARCHAR(120) NULL,
  TrangThai  VARCHAR(20)  NOT NULL DEFAULT 'DANG_LAM',
  CONSTRAINT CK_NhanVien_ChucVu    CHECK (ChucVu IN ('QUAN_LY','LE_TAN','BUONG_PHONG','KE_TOAN')),
  CONSTRAINT CK_NhanVien_TrangThai CHECK (TrangThai IN ('DANG_LAM','NGHI_VIEC'))
) ENGINE=InnoDB;

CREATE TABLE TAI_KHOAN (
  TenDangNhap  VARCHAR(50) PRIMARY KEY,
  MatKhauHash  CHAR(60)    NOT NULL COMMENT 'Băm bcrypt, không lưu mật khẩu gốc',
  VaiTro       VARCHAR(20) NOT NULL,
  MaNV         INT         NOT NULL,
  TrangThai    VARCHAR(20) NOT NULL DEFAULT 'HOAT_DONG',
  CONSTRAINT UQ_TaiKhoan_NhanVien UNIQUE (MaNV),
  CONSTRAINT FK_TaiKhoan_NhanVien FOREIGN KEY (MaNV) REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_TaiKhoan_VaiTro    CHECK (VaiTro IN ('QUAN_LY','LE_TAN','BUONG_PHONG','KE_TOAN')),
  CONSTRAINT CK_TaiKhoan_TrangThai CHECK (TrangThai IN ('HOAT_DONG','KHOA'))
) ENGINE=InnoDB;

-- ---------- TV2: Loại phòng, phòng ----------
CREATE TABLE LOAI_PHONG (
  MaLoai      INT AUTO_INCREMENT PRIMARY KEY,
  TenLoai     VARCHAR(60)   NOT NULL,
  SucChua     TINYINT       NOT NULL,
  SoGiuong    TINYINT       NOT NULL,
  GiaNiemYet  DECIMAL(12,0) NOT NULL,
  MoTa        VARCHAR(255)  NULL,
  CONSTRAINT UQ_LoaiPhong_Ten UNIQUE (TenLoai),
  CONSTRAINT CK_LoaiPhong_SucChua  CHECK (SucChua BETWEEN 1 AND 10),
  CONSTRAINT CK_LoaiPhong_SoGiuong CHECK (SoGiuong BETWEEN 1 AND 6),
  CONSTRAINT CK_LoaiPhong_Gia      CHECK (GiaNiemYet > 0)
) ENGINE=InnoDB;

CREATE TABLE PHONG (
  MaPhong          INT AUTO_INCREMENT PRIMARY KEY,
  SoPhong          VARCHAR(10) NOT NULL,
  Tang             TINYINT     NOT NULL,
  MaLoai           INT         NOT NULL,
  TrangThaiSuDung  VARCHAR(20) NOT NULL DEFAULT 'TRONG',
  TrangThaiVeSinh  VARCHAR(20) NOT NULL DEFAULT 'SACH',
  CONSTRAINT UQ_Phong_SoPhong UNIQUE (SoPhong),
  CONSTRAINT FK_Phong_LoaiPhong FOREIGN KEY (MaLoai) REFERENCES LOAI_PHONG(MaLoai),
  CONSTRAINT CK_Phong_Tang    CHECK (Tang BETWEEN 1 AND 50),
  CONSTRAINT CK_Phong_SuDung  CHECK (TrangThaiSuDung IN ('TRONG','DANG_SU_DUNG','BAO_TRI')),
  CONSTRAINT CK_Phong_VeSinh  CHECK (TrangThaiVeSinh IN ('SACH','CAN_DON','DANG_DON'))
) ENGINE=InnoDB;

-- ---------- TV6: Vệ sinh, bảo trì ----------
CREATE TABLE VE_SINH (
  MaVS     INT AUTO_INCREMENT PRIMARY KEY,
  MaPhong  INT NOT NULL,
  MaNV     INT NOT NULL,
  BatDau   DATETIME NULL COMMENT 'NULL khi mới phân công, chưa bắt đầu dọn',
  KetThuc  DATETIME NULL,
  KetQua   VARCHAR(20) NOT NULL DEFAULT 'CHO_DON',
  CONSTRAINT FK_VeSinh_Phong    FOREIGN KEY (MaPhong) REFERENCES PHONG(MaPhong),
  CONSTRAINT FK_VeSinh_NhanVien FOREIGN KEY (MaNV)    REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_VeSinh_KetQua   CHECK (KetQua IN ('CHO_DON','DANG_DON','DAT','KHONG_DAT')),
  CONSTRAINT CK_VeSinh_ThoiGian CHECK (KetThuc IS NULL OR (BatDau IS NOT NULL AND KetThuc >= BatDau)),
  CONSTRAINT CK_VeSinh_HoanTat  CHECK ((KetQua IN ('DAT','KHONG_DAT')) = (KetThuc IS NOT NULL))
) ENGINE=InnoDB;

CREATE TABLE BAO_TRI (
  MaBT       INT AUTO_INCREMENT PRIMARY KEY,
  MaPhong    INT  NOT NULL,
  MaNV       INT  NOT NULL,
  TuNgay     DATE NOT NULL,
  DenNgay    DATE NOT NULL COMMENT 'Phòng bị khóa đến hết ngày này',
  NoiDung    VARCHAR(255)  NOT NULL,
  ChiPhi     DECIMAL(12,0) NOT NULL DEFAULT 0,
  TrangThai  VARCHAR(20)   NOT NULL DEFAULT 'CHO_XU_LY',
  CONSTRAINT FK_BaoTri_Phong    FOREIGN KEY (MaPhong) REFERENCES PHONG(MaPhong),
  CONSTRAINT FK_BaoTri_NhanVien FOREIGN KEY (MaNV)    REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_BaoTri_Ngay      CHECK (DenNgay >= TuNgay),
  CONSTRAINT CK_BaoTri_ChiPhi    CHECK (ChiPhi >= 0),
  CONSTRAINT CK_BaoTri_TrangThai CHECK (TrangThai IN ('CHO_XU_LY','DANG_XU_LY','HOAN_TAT','HUY'))
) ENGINE=InnoDB;

-- ---------- TV3: Đặt phòng ----------
CREATE TABLE DAT_PHONG (
  MaDP           INT AUTO_INCREMENT PRIMARY KEY,
  MaKH           INT      NOT NULL COMMENT 'Khách đứng tên đơn',
  MaNV           INT      NOT NULL COMMENT 'Nhân viên lập đơn',
  NgayDat        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayNhanDuKien DATE     NOT NULL,
  NgayTraDuKien  DATE     NOT NULL,
  TrangThai      VARCHAR(20) NOT NULL DEFAULT 'CHO_XAC_NHAN',
  CONSTRAINT FK_DatPhong_KhachHang FOREIGN KEY (MaKH) REFERENCES KHACH_HANG(MaKH),
  CONSTRAINT FK_DatPhong_NhanVien  FOREIGN KEY (MaNV) REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_DatPhong_Ngay      CHECK (NgayTraDuKien > NgayNhanDuKien),
  CONSTRAINT CK_DatPhong_TrangThai CHECK (TrangThai IN
    ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_LUU_TRU','DA_TRA_PHONG','DA_HUY','KHONG_DEN'))
) ENGINE=InnoDB;

CREATE TABLE CT_DAT_PHONG (
  MaCTDP            INT AUTO_INCREMENT PRIMARY KEY,
  MaDP              INT           NOT NULL,
  MaPhong           INT           NOT NULL,
  DonGia            DECIMAL(12,0) NOT NULL COMMENT 'Giá 1 đêm, chốt tại thời điểm đặt',
  SoKhach           TINYINT       NOT NULL,
  ThoiDiemCheckIn   DATETIME NULL,
  ThoiDiemCheckOut  DATETIME NULL,
  CONSTRAINT UQ_CTDatPhong UNIQUE (MaDP, MaPhong),
  CONSTRAINT FK_CTDatPhong_DatPhong FOREIGN KEY (MaDP)    REFERENCES DAT_PHONG(MaDP),
  CONSTRAINT FK_CTDatPhong_Phong    FOREIGN KEY (MaPhong) REFERENCES PHONG(MaPhong),
  CONSTRAINT CK_CTDatPhong_Gia      CHECK (DonGia > 0),
  CONSTRAINT CK_CTDatPhong_SoKhach  CHECK (SoKhach >= 1),
  CONSTRAINT CK_CTDatPhong_ThoiGian CHECK (ThoiDiemCheckOut IS NULL
    OR (ThoiDiemCheckIn IS NOT NULL AND ThoiDiemCheckOut >= ThoiDiemCheckIn))
) ENGINE=InnoDB;

CREATE TABLE LUU_TRU_KHACH (
  MaCTDP  INT NOT NULL,
  MaKH    INT NOT NULL,
  PRIMARY KEY (MaCTDP, MaKH),
  CONSTRAINT FK_LuuTru_CTDatPhong FOREIGN KEY (MaCTDP) REFERENCES CT_DAT_PHONG(MaCTDP),
  CONSTRAINT FK_LuuTru_KhachHang  FOREIGN KEY (MaKH)   REFERENCES KHACH_HANG(MaKH)
) ENGINE=InnoDB;

CREATE TABLE HUY_PHONG (
  MaHuy         INT AUTO_INCREMENT PRIMARY KEY,
  MaDP          INT           NOT NULL,
  MaNV          INT           NOT NULL,
  ThoiDiemHuy   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  LyDo          VARCHAR(255)  NOT NULL,
  PhiHuy        DECIMAL(12,0) NOT NULL DEFAULT 0,
  CONSTRAINT UQ_HuyPhong_DatPhong UNIQUE (MaDP),
  CONSTRAINT FK_HuyPhong_DatPhong FOREIGN KEY (MaDP) REFERENCES DAT_PHONG(MaDP),
  CONSTRAINT FK_HuyPhong_NhanVien FOREIGN KEY (MaNV) REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_HuyPhong_Phi CHECK (PhiHuy >= 0)
) ENGINE=InnoDB;

-- ---------- TV4: Dịch vụ, hóa đơn, thanh toán ----------
CREATE TABLE DICH_VU (
  MaDV       INT AUTO_INCREMENT PRIMARY KEY,
  TenDV      VARCHAR(100)  NOT NULL,
  DonViTinh  VARCHAR(30)   NOT NULL,
  DonGia     DECIMAL(12,0) NOT NULL,
  TrangThai  VARCHAR(20)   NOT NULL DEFAULT 'DANG_BAN',
  CONSTRAINT UQ_DichVu_Ten UNIQUE (TenDV),
  CONSTRAINT CK_DichVu_Gia CHECK (DonGia >= 0),
  CONSTRAINT CK_DichVu_TrangThai CHECK (TrangThai IN ('DANG_BAN','NGUNG_BAN'))
) ENGINE=InnoDB;

CREATE TABLE SU_DUNG_DV (
  MaSD      INT AUTO_INCREMENT PRIMARY KEY,
  MaCTDP    INT           NOT NULL,
  MaDV      INT           NOT NULL,
  MaNV      INT           NOT NULL,
  SoLuong   SMALLINT      NOT NULL,
  DonGia    DECIMAL(12,0) NOT NULL COMMENT 'Giá chốt tại thời điểm sử dụng',
  ThoiDiem  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT FK_SuDungDV_CTDatPhong FOREIGN KEY (MaCTDP) REFERENCES CT_DAT_PHONG(MaCTDP),
  CONSTRAINT FK_SuDungDV_DichVu     FOREIGN KEY (MaDV)   REFERENCES DICH_VU(MaDV),
  CONSTRAINT FK_SuDungDV_NhanVien   FOREIGN KEY (MaNV)   REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_SuDungDV_SoLuong    CHECK (SoLuong > 0),
  CONSTRAINT CK_SuDungDV_Gia        CHECK (DonGia >= 0)
) ENGINE=InnoDB;

CREATE TABLE HOA_DON (
  MaHD        INT AUTO_INCREMENT PRIMARY KEY,
  MaDP        INT           NOT NULL,
  MaNV        INT           NOT NULL,
  NgayLap     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  TienPhong   DECIMAL(12,0) NOT NULL DEFAULT 0,
  TienDichVu  DECIMAL(12,0) NOT NULL DEFAULT 0,
  PhuThu      DECIMAL(12,0) NOT NULL DEFAULT 0,
  GiamGia     DECIMAL(12,0) NOT NULL DEFAULT 0,
  TongTien    DECIMAL(12,0) NOT NULL DEFAULT 0 COMMENT 'Số liệu chốt khi lập hóa đơn',
  TrangThai   VARCHAR(20)   NOT NULL DEFAULT 'CHUA_THANH_TOAN',
  CONSTRAINT UQ_HoaDon_DatPhong UNIQUE (MaDP),
  CONSTRAINT FK_HoaDon_DatPhong FOREIGN KEY (MaDP) REFERENCES DAT_PHONG(MaDP),
  CONSTRAINT FK_HoaDon_NhanVien FOREIGN KEY (MaNV) REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_HoaDon_KhongAm CHECK (TienPhong >= 0 AND TienDichVu >= 0 AND PhuThu >= 0 AND GiamGia >= 0),
  CONSTRAINT CK_HoaDon_Tong    CHECK (TongTien = TienPhong + TienDichVu + PhuThu - GiamGia AND TongTien >= 0),
  CONSTRAINT CK_HoaDon_TrangThai CHECK (TrangThai IN ('CHUA_THANH_TOAN','DA_THANH_TOAN'))
) ENGINE=InnoDB;

CREATE TABLE THANH_TOAN (
  MaTT          INT AUTO_INCREMENT PRIMARY KEY,
  MaDP          INT           NOT NULL,
  MaNV          INT           NOT NULL,
  LoaiGiaoDich  VARCHAR(20)   NOT NULL,
  SoTien        DECIMAL(12,0) NOT NULL,
  PhuongThuc    VARCHAR(20)   NOT NULL,
  ThoiDiem      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT FK_ThanhToan_DatPhong FOREIGN KEY (MaDP) REFERENCES DAT_PHONG(MaDP),
  CONSTRAINT FK_ThanhToan_NhanVien FOREIGN KEY (MaNV) REFERENCES NHAN_VIEN(MaNV),
  CONSTRAINT CK_ThanhToan_Loai   CHECK (LoaiGiaoDich IN ('COC','THANH_TOAN','HOAN')),
  CONSTRAINT CK_ThanhToan_SoTien CHECK (SoTien > 0),
  CONSTRAINT CK_ThanhToan_PhuongThuc CHECK (PhuongThuc IN ('TIEN_MAT','CHUYEN_KHOAN','THE'))
) ENGINE=InnoDB;

-- ---------- TV5: Lịch sử ----------
CREATE TABLE LICH_SU_DAT_PHONG (
  MaLS          INT AUTO_INCREMENT PRIMARY KEY,
  MaDP          INT         NOT NULL,
  MaNV          INT         NULL COMMENT 'NULL khi hệ thống tự xử lý',
  TrangThaiCu   VARCHAR(20) NULL COMMENT 'NULL ở dòng tạo đơn',
  TrangThaiMoi  VARCHAR(20) NOT NULL,
  ThoiDiem      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT FK_LichSu_DatPhong FOREIGN KEY (MaDP) REFERENCES DAT_PHONG(MaDP),
  CONSTRAINT FK_LichSu_NhanVien FOREIGN KEY (MaNV) REFERENCES NHAN_VIEN(MaNV)
) ENGINE=InnoDB;

-- ---------- Chỉ mục cho truy vấn hay dùng ----------
-- (Khóa chính, UNIQUE và khóa ngoại đã được InnoDB tự tạo chỉ mục.)
CREATE INDEX IX_KhachHang_HoTen     ON KHACH_HANG(HoTen);
CREATE INDEX IX_KhachHang_SDT       ON KHACH_HANG(SDT);
CREATE INDEX IX_DatPhong_TrangThai  ON DAT_PHONG(TrangThai, NgayNhanDuKien, NgayTraDuKien);
CREATE INDEX IX_HoaDon_NgayLap      ON HOA_DON(NgayLap, TrangThai);
CREATE INDEX IX_BaoTri_Lich         ON BAO_TRI(MaPhong, TrangThai, TuNgay, DenNgay);
CREATE INDEX IX_VeSinh_KetQua       ON VE_SINH(MaPhong, KetQua);
