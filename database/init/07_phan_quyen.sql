-- =====================================================================
-- 07. PHÂN QUYỀN Ở TẦNG CƠ SỞ DỮ LIỆU
-- Backend dùng MỘT kết nối riêng cho mỗi vai trò, nên dù API có lỗi thì MySQL vẫn chặn.
-- Mật khẩu dưới đây chỉ dùng cho môi trường học tập, phải trùng với docker-compose.yml.
-- =====================================================================
SET NAMES utf8mb4;
USE qlks;
CREATE ROLE r_quan_ly, r_le_tan, r_buong_phong, r_ke_toan;

-- ---------- Quản lý ----------
GRANT SELECT, EXECUTE ON qlks.* TO r_quan_ly;
GRANT INSERT, UPDATE ON qlks.KHACH_HANG TO r_quan_ly;
GRANT INSERT, UPDATE ON qlks.NHAN_VIEN  TO r_quan_ly;
GRANT INSERT, UPDATE ON qlks.TAI_KHOAN  TO r_quan_ly;
GRANT INSERT, UPDATE ON qlks.LOAI_PHONG TO r_quan_ly;
GRANT UPDATE ON qlks.PHONG TO r_quan_ly;
GRANT INSERT, UPDATE, DELETE ON qlks.DICH_VU TO r_quan_ly;
-- Dịch vụ chỉ chuyển sang "ngừng bán", không xóa -> thu hồi quyền DELETE.
REVOKE DELETE ON qlks.DICH_VU FROM r_quan_ly;

-- ---------- Quyền đọc chung ----------
GRANT SELECT ON qlks.LOAI_PHONG TO r_le_tan, r_buong_phong, r_ke_toan;
GRANT SELECT ON qlks.PHONG      TO r_le_tan, r_buong_phong, r_ke_toan;
GRANT SELECT (MaNV, HoTen, ChucVu, TrangThai) ON qlks.NHAN_VIEN TO r_le_tan, r_buong_phong, r_ke_toan;

-- ---------- Lễ tân ----------
GRANT SELECT, UPDATE ON qlks.KHACH_HANG TO r_le_tan;
GRANT SELECT ON qlks.DAT_PHONG         TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.CT_DAT_PHONG      TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.LUU_TRU_KHACH     TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.HUY_PHONG         TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.DICH_VU           TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.SU_DUNG_DV        TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.HOA_DON           TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.THANH_TOAN        TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.vw_TinhTrangPhong TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.vw_DonDatPhong    TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.vw_LichSuDatPhong TO r_le_tan, r_ke_toan;
GRANT SELECT ON qlks.vw_PhongCanDon    TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_ThemKhachHang      TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_TimKhachHang       TO r_le_tan, r_ke_toan;
GRANT EXECUTE ON PROCEDURE qlks.sp_DanhSachPhongTrong TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_DatPhong           TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_XacNhanDatPhong    TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_DoiNgayDatPhong    TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_CheckIn            TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_ThemKhachLuuTru    TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_XoaKhachLuuTru     TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_HuyDatPhong        TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_XuLyDonQuaHan      TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_ThemDichVu         TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_CheckOut           TO r_le_tan;
GRANT EXECUTE ON PROCEDURE qlks.sp_BaoCanDon          TO r_le_tan, r_buong_phong;
GRANT EXECUTE ON PROCEDURE qlks.sp_LapHoaDon          TO r_le_tan, r_ke_toan;
GRANT EXECUTE ON PROCEDURE qlks.sp_ThanhToan          TO r_le_tan, r_ke_toan;
GRANT EXECUTE ON FUNCTION  qlks.fn_TinhPhiHuy         TO r_le_tan, r_ke_toan;
GRANT EXECUTE ON FUNCTION  qlks.fn_TinhPhuThu         TO r_le_tan, r_ke_toan;
GRANT EXECUTE ON FUNCTION  qlks.fn_TinhTienPhong      TO r_le_tan, r_ke_toan;
GRANT EXECUTE ON FUNCTION  qlks.fn_TinhTienDichVu     TO r_le_tan, r_ke_toan;
GRANT EXECUTE ON FUNCTION  qlks.fn_CocToiThieu        TO r_le_tan, r_ke_toan;

-- ---------- Buồng phòng (không xem được khách hàng, đơn, tiền) ----------
GRANT SELECT ON qlks.VE_SINH        TO r_buong_phong;
GRANT SELECT ON qlks.BAO_TRI        TO r_buong_phong;
GRANT SELECT ON qlks.vw_PhongCanDon TO r_buong_phong;
GRANT SELECT ON qlks.vw_LichBaoTri  TO r_buong_phong;
GRANT EXECUTE ON PROCEDURE qlks.sp_PhanCongVeSinh       TO r_buong_phong;
GRANT EXECUTE ON PROCEDURE qlks.sp_TuDongPhanCongVeSinh TO r_buong_phong;
GRANT EXECUTE ON PROCEDURE qlks.sp_CapNhatVeSinh        TO r_buong_phong;
GRANT EXECUTE ON PROCEDURE qlks.sp_TaoPhieuBaoTri       TO r_buong_phong;
GRANT EXECUTE ON PROCEDURE qlks.sp_HoanTatBaoTri        TO r_buong_phong;
GRANT EXECUTE ON PROCEDURE qlks.sp_HuyBaoTri            TO r_buong_phong;

-- ---------- Kế toán (xem đơn, lập hóa đơn, thu tiền, báo cáo) ----------
GRANT SELECT ON qlks.KHACH_HANG       TO r_ke_toan;
GRANT SELECT ON qlks.vw_DoanhThu      TO r_ke_toan;
GRANT SELECT ON qlks.vw_CongSuatPhong TO r_ke_toan;
GRANT EXECUTE ON PROCEDURE qlks.sp_BaoCaoDoanhThu  TO r_ke_toan;
GRANT EXECUTE ON PROCEDURE qlks.sp_BaoCaoLoaiPhong TO r_ke_toan;
GRANT EXECUTE ON PROCEDURE qlks.sp_BaoCaoDichVu    TO r_ke_toan;
GRANT EXECUTE ON PROCEDURE qlks.sp_BaoCaoCongSuat  TO r_ke_toan;
GRANT EXECUTE ON PROCEDURE qlks.sp_BaoCaoTyLeHuy   TO r_ke_toan;

-- ---------- Người dùng kết nối ----------
CREATE USER 'app_quanly'@'%'    IDENTIFIED BY 'QuanLy_Db#2026'    DEFAULT ROLE r_quan_ly;
CREATE USER 'app_letan'@'%'     IDENTIFIED BY 'LeTan_Db#2026'     DEFAULT ROLE r_le_tan;
CREATE USER 'app_buongphong'@'%' IDENTIFIED BY 'BuongPhong_Db#2026' DEFAULT ROLE r_buong_phong;
CREATE USER 'app_ketoan'@'%'    IDENTIFIED BY 'KeToan_Db#2026'    DEFAULT ROLE r_ke_toan;

-- Đăng nhập: chỉ đọc được tài khoản và đổi mật khẩu.
CREATE USER 'app_dangnhap'@'%' IDENTIFIED BY 'DangNhap_Db#2026';
GRANT SELECT, UPDATE (MatKhauHash) ON qlks.TAI_KHOAN TO 'app_dangnhap'@'%';
GRANT SELECT ON qlks.NHAN_VIEN TO 'app_dangnhap'@'%';

-- Sao lưu và phục hồi.
CREATE USER 'app_saoluu'@'%' IDENTIFIED BY 'SaoLuu_Db#2026';
GRANT ALL PRIVILEGES ON qlks.* TO 'app_saoluu'@'%';
GRANT SHOW_ROUTINE, SET_ANY_DEFINER, ALLOW_NONEXISTENT_DEFINER, SYSTEM_USER ON *.* TO 'app_saoluu'@'%';
