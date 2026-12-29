# 3. Xử lý, an toàn và trình bày thông tin

Đối chiếu với yêu cầu của môn:

| Yêu cầu | Cần | Có |
|---|:-:|:-:|
| Stored procedure | 5 | 31 |
| Trigger | 5 | 15 |
| Function | 3 | 11 |
| Cursor | 2 | 3 |
| Báo cáo | 5 | 5 |
| Xác thực, phân quyền, import, export, backup, restore | đủ | đủ |

## Theo thành viên

| TV | Thủ tục | Hàm | Trigger | View |
|---|---|---|---|---|
| 1 | sp_ThemKhachHang, sp_TimKhachHang | | trg_NhanVien_KhoaTaiKhoan, trg_TaiKhoan_KiemTraMoKhoa | |
| 2 | sp_ThemPhong, sp_CapNhatGiaPhong, sp_DanhSachPhongTrong | fn_PhongTrong, fn_KiemTraPhongTrong | trg_Phong_KiemTraSach (cùng TV6) | vw_TinhTrangPhong |
| 3 | sp_DatPhong, sp_XacNhanDatPhong, sp_DoiNgayDatPhong, sp_CheckIn, sp_HuyDatPhong, sp_KetThucDonHuy, sp_XuLyDonQuaHan, sp_ThemKhachLuuTru, sp_XoaKhachLuuTru | fn_TinhPhiHuy, fn_CocToiThieu | trg_CTDatPhong_ChongTrung, trg_DatPhong_KiemTraDoiNgay, trg_DatPhong_KhongXoa, trg_LuuTruKhach_KiemTra | vw_DonDatPhong |
| 4 | sp_ThemDichVu, sp_LapHoaDon, sp_ThanhToan, sp_CheckOut | fn_SoDem, fn_TinhTienPhong, fn_TinhTienDichVu, fn_TinhPhuThu, fn_DaThu, fn_TongPhaiTra, fn_ConPhaiTra | trg_SuDungDV_KiemTra, trg_ThanhToan_CapNhatHoaDon, trg_CTDatPhong_CapNhatPhong | |
| 5 | sp_BaoCaoDoanhThu, sp_BaoCaoLoaiPhong, sp_BaoCaoDichVu, sp_BaoCaoCongSuat, sp_BaoCaoTyLeHuy | | trg_DatPhong_LichSuThem, trg_DatPhong_LichSuSua | vw_LichSuDatPhong, vw_DoanhThu, vw_CongSuatPhong |
| 6 | sp_BaoCanDon, sp_PhanCongVeSinh, sp_CapNhatVeSinh, sp_TuDongPhanCongVeSinh, sp_TaoPhieuBaoTri, sp_HoanTatBaoTri, sp_HuyBaoTri, sp_KhoaPhongDenLichBaoTri | | trg_VeSinh_CapNhatPhong, trg_BaoTri_ThemKhoaPhong, trg_BaoTri_CapNhatPhong | vw_PhongCanDon, vw_LichBaoTri |

`fn_PhongTrong` trả về **số** phòng trống vì hàm của MySQL không trả về bảng. Danh sách phòng lấy từ `sp_DanhSachPhongTrong`, dùng chung điều kiện `fn_KiemTraPhongTrong`.

## Cursor

1. `sp_XuLyDonQuaHan` duyệt đơn mà đến 12:00 hôm sau ngày nhận khách vẫn chưa tới. Mỗi đơn có trạng thái, phí và số tiền hoàn khác nhau.
2. `sp_TuDongPhanCongVeSinh` duyệt phòng cần dọn, giao cho người đang ít việc nhất. Mỗi lần giao làm thay đổi lựa chọn kế tiếp nên không gộp thành một câu lệnh được.
3. `sp_KhoaPhongDenLichBaoTri` duyệt phiếu đến lịch và khóa phòng.

Hai event chạy nền: đơn quá hạn mỗi giờ, lịch bảo trì mỗi 10 phút.

## Chống đặt trùng khi hai lễ tân thao tác cùng lúc

Kiểm tra rồi mới ghi là chưa đủ: hai giao dịch có thể cùng thấy phòng trống. `sp_DatPhong` khóa các dòng `PHONG` bằng `SELECT ... FOR UPDATE` trước khi kiểm tra, nên giao dịch sau phải đợi giao dịch trước `COMMIT` rồi mới đọc và thấy phòng đã được giữ. Trigger cũng khóa và kiểm tra lại, nên thêm trực tiếp vào bảng vẫn bị chặn.

## Công thức tính tiền

```
Số đêm        = max(1, ngày trả - ngày nhận)
Tiền phòng    = tổng (đơn giá phòng x số đêm)
Tổng hóa đơn  = tiền phòng + dịch vụ + phụ thu - giảm giá
Còn phải trả  = tổng hóa đơn - (cọc + thanh toán) + hoàn tiền
```

### Ví dụ tính tay

**1.** Phòng 600.000, 2 đêm, 2 suất ăn 150.000, giảm 50.000, trả 11:30.
Tiền phòng 1.200.000 + dịch vụ 300.000 - 50.000 = **1.450.000**. Cọc tối thiểu 360.000, còn phải trả 1.090.000.

**2.** Hai phòng 1.100.000 và 1.400.000, 3 đêm, đưa đón 350.000, trả 14:30.
Tiền phòng 2.500.000 x 3 = 7.500.000. Phụ thu 30% x 2.500.000 = 750.000. Tổng **8.600.000**.

**3.** Phòng 1.500.000, 1 đêm, trả trễ 1 ngày lúc 16:00.
Phụ thu (1 + 50%) x 1.500.000 = 2.250.000. Tổng **3.750.000**.

**4.** Đơn đã xác nhận, phòng 450.000, 2 đêm. Hủy đúng 48 giờ trước 14:00 ngày nhận: 0. Muộn hơn một phút: **450.000**.

**5.** Như ví dụ 4 nhưng đơn chưa xác nhận: hủy lúc nào cũng **0**.

`database/kiem_thu/vi_du_tinh_tay.sql` chạy lại cả bốn ví dụ trên CSDL; 8/8 giá trị khớp.

## An toàn thông tin

- **Xác thực:** mật khẩu băm bcrypt; token hết hạn sau 8 giờ; sai 10 lần trong 15 phút thì tạm chặn. Khóa tài khoản có hiệu lực ngay.
- **Phân quyền hai lớp:** API kiểm tra vai trò, và backend kết nối MySQL bằng người dùng riêng của từng vai trò (`app_letan`, `app_ketoan`...). Lễ tân không `UPDATE` được bảng hóa đơn, chỉ gọi được thủ tục đã cấp quyền. Xem `07_phan_quyen.sql`.
- **Import:** nhập khách từ CSV, báo lỗi theo từng dòng. Cột: `HoTen, CCCD_HoChieu, SDT, Email, QuocTich, NgaySinh`.
- **Export:** khách hàng, đơn đặt phòng và cả năm báo cáo ra CSV.
- **Backup, restore:** `mysqldump` và `mysql` trong trang Sao lưu. Trước khi phục hồi, hệ thống tự sao lưu dữ liệu hiện tại. Chỉ phục hồi từ bản do hệ thống tạo, không nhận tệp SQL tải lên. Bản sao lưu không gồm người dùng và quyền MySQL; phần đó nằm trong `07_phan_quyen.sql`.

## Báo cáo

| Báo cáo | Thủ tục | Cách tính |
|---|---|---|
| Doanh thu ngày, tháng | sp_BaoCaoDoanhThu | Hóa đơn đã thanh toán, theo ngày lập. Phí hủy không nằm ở đây |
| Theo loại phòng | sp_BaoCaoLoaiPhong | Chỉ tiền phòng, chưa gồm phụ thu và giảm giá |
| Theo dịch vụ | sp_BaoCaoDichVu | Dịch vụ thuộc hóa đơn đã thanh toán |
| Công suất phòng | sp_BaoCaoCongSuat | Phòng có khách trong đêm / tổng số phòng |
| Tỷ lệ hủy | sp_BaoCaoTyLeHuy | Theo tháng nhận dự kiến, gồm cả khách không đến |
