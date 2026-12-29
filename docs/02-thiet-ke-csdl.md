# 2. Thiết kế cơ sở dữ liệu

## ERD

```mermaid
erDiagram
  KHACH_HANG ||--o{ DAT_PHONG : "đứng tên"
  NHAN_VIEN ||--o| TAI_KHOAN : "có"
  NHAN_VIEN ||--o{ DAT_PHONG : "lập"
  LOAI_PHONG ||--o{ PHONG : "gồm"
  DAT_PHONG ||--|{ CT_DAT_PHONG : "gồm"
  PHONG ||--o{ CT_DAT_PHONG : "được đặt"
  CT_DAT_PHONG ||--o{ LUU_TRU_KHACH : "có"
  KHACH_HANG ||--o{ LUU_TRU_KHACH : "ở"
  DAT_PHONG ||--o| HUY_PHONG : "bị hủy"
  CT_DAT_PHONG ||--o{ SU_DUNG_DV : "dùng"
  DICH_VU ||--o{ SU_DUNG_DV : "được dùng"
  DAT_PHONG ||--o| HOA_DON : "có"
  DAT_PHONG ||--o{ THANH_TOAN : "có"
  DAT_PHONG ||--|{ LICH_SU_DAT_PHONG : "ghi"
  PHONG ||--o{ VE_SINH : "được dọn"
  NHAN_VIEN ||--o{ VE_SINH : "dọn"
  PHONG ||--o{ BAO_TRI : "được sửa"
  NHAN_VIEN ||--o{ BAO_TRI : "phụ trách"
```

`NHAN_VIEN` còn liên kết một nhiều với `HUY_PHONG`, `SU_DUNG_DV`, `HOA_DON`, `THANH_TOAN`, `LICH_SU_DAT_PHONG` (người thao tác); lược bỏ trên hình cho dễ đọc.

## Lược đồ quan hệ

Khóa chính in đậm, khóa ngoại có dấu #.

- KHACH_HANG(**MaKH**, HoTen, CCCD_HoChieu, SDT, Email, QuocTich, NgaySinh)
- NHAN_VIEN(**MaNV**, HoTen, ChucVu, SDT, Email, TrangThai)
- TAI_KHOAN(**TenDangNhap**, MatKhauHash, VaiTro, MaNV#, TrangThai)
- LOAI_PHONG(**MaLoai**, TenLoai, SucChua, SoGiuong, GiaNiemYet, MoTa)
- PHONG(**MaPhong**, SoPhong, Tang, MaLoai#, TrangThaiSuDung, TrangThaiVeSinh)
- DAT_PHONG(**MaDP**, MaKH#, MaNV#, NgayDat, NgayNhanDuKien, NgayTraDuKien, TrangThai)
- CT_DAT_PHONG(**MaCTDP**, MaDP#, MaPhong#, DonGia, SoKhach, ThoiDiemCheckIn, ThoiDiemCheckOut)
- LUU_TRU_KHACH(**MaCTDP**#, **MaKH**#)
- HUY_PHONG(**MaHuy**, MaDP#, MaNV#, ThoiDiemHuy, LyDo, PhiHuy)
- DICH_VU(**MaDV**, TenDV, DonViTinh, DonGia, TrangThai)
- SU_DUNG_DV(**MaSD**, MaCTDP#, MaDV#, MaNV#, SoLuong, DonGia, ThoiDiem)
- HOA_DON(**MaHD**, MaDP#, MaNV#, NgayLap, TienPhong, TienDichVu, PhuThu, GiamGia, TongTien, TrangThai)
- THANH_TOAN(**MaTT**, MaDP#, MaNV#, LoaiGiaoDich, SoTien, PhuongThuc, ThoiDiem)
- LICH_SU_DAT_PHONG(**MaLS**, MaDP#, MaNV#, TrangThaiCu, TrangThaiMoi, ThoiDiem)
- VE_SINH(**MaVS**, MaPhong#, MaNV#, BatDau, KetThuc, KetQua)
- BAO_TRI(**MaBT**, MaPhong#, MaNV#, TuNgay, DenNgay, NoiDung, ChiPhi, TrangThai)

## Chuẩn hóa

Các bảng đạt 3NF: mọi thuộc tính đều nguyên tố, phụ thuộc vào toàn bộ khóa và không phụ thuộc bắc cầu. Ví dụ giá và sức chứa phụ thuộc loại phòng nên nằm ở `LOAI_PHONG`, không lặp lại trong `PHONG`.

Những chỗ cần giải thích khi bảo vệ:

- **`DonGia` trong `CT_DAT_PHONG` và `SU_DUNG_DV` không dư thừa.** Đó là giá tại thời điểm giao dịch, một sự kiện khác với giá niêm yết hiện tại. Đổi giá không làm sai đơn cũ.
- **Các cột tiền trong `HOA_DON` phi chuẩn hóa có chủ đích.** Có thể tính lại từ chi tiết, nhưng hóa đơn là chứng từ phải cố định. `CK_HoaDon_Tong` giữ cho tổng luôn bằng các thành phần, và `sp_CheckOut` từ chối nếu hóa đơn lệch với chi phí hiện tại.
- **`TrangThaiSuDung` của `PHONG` suy ra được** từ đơn đang lưu trú và phiếu bảo trì. Nhóm lưu sẵn để tra cứu nhanh; trigger cập nhật để không lệch.

Thay đổi so với khung ban đầu: thêm `TAI_KHOAN.TrangThai` để khóa tài khoản khi nhân viên nghỉ việc, và `LICH_SU_DAT_PHONG.MaNV` cho phép NULL khi hệ thống tự xử lý.

## Tân từ và từ điển dữ liệu

### KHACH_HANG (TV1)

Mỗi khách có mã riêng, xác định bởi CCCD hoặc hộ chiếu không trùng; ghi họ tên, điện thoại, email, quốc tịch, ngày sinh.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaKH | int |  | PK |  |
| HoTen | varchar(100) |  |  |  |
| CCCD_HoChieu | varchar(20) |  | UNIQUE |  |
| SDT | varchar(20) |  |  |  |
| Email | varchar(120) | Có |  |  |
| QuocTich | varchar(50) |  |  | Mặc định Việt Nam.  |
| NgaySinh | date | Có |  |  |

Ràng buộc:

- `CK_KhachHang_HoTen`: `CHAR_LENGTH(TRIM(HoTen)) > 0`
- `CK_KhachHang_CCCD`: `REGEXP_LIKE(CCCD_HoChieu, '^[A-Za-z0-9]{6,20}$')`
- `CK_KhachHang_Email`: `Email IS NULL OR Email LIKE '%_@_%._%'`

### NHAN_VIEN (TV1)

Mỗi nhân viên có mã riêng, một chức vụ, và đang làm hoặc đã nghỉ việc.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaNV | int |  | PK |  |
| HoTen | varchar(100) |  |  |  |
| ChucVu | varchar(20) |  |  |  |
| SDT | varchar(20) |  |  |  |
| Email | varchar(120) | Có |  |  |
| TrangThai | varchar(20) |  |  | Mặc định DANG_LAM.  |

Ràng buộc:

- `CK_NhanVien_ChucVu`: `ChucVu IN ('QUAN_LY','LE_TAN','BUONG_PHONG','KE_TOAN')`
- `CK_NhanVien_TrangThai`: `TrangThai IN ('DANG_LAM','NGHI_VIEC')`

### TAI_KHOAN (TV1)

Mỗi tài khoản thuộc đúng một nhân viên, có một vai trò và mật khẩu lưu dạng băm; mỗi nhân viên có tối đa một tài khoản.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| TenDangNhap | varchar(50) |  | PK |  |
| MatKhauHash | char(60) |  |  | Băm bcrypt, không lưu mật khẩu gốc |
| VaiTro | varchar(20) |  |  |  |
| MaNV | int |  | FK NHAN_VIEN, UNIQUE |  |
| TrangThai | varchar(20) |  |  | Mặc định HOAT_DONG.  |

Ràng buộc:

- `CK_TaiKhoan_VaiTro`: `VaiTro IN ('QUAN_LY','LE_TAN','BUONG_PHONG','KE_TOAN')`
- `CK_TaiKhoan_TrangThai`: `TrangThai IN ('HOAT_DONG','KHOA')`

### LOAI_PHONG (TV2)

Mỗi loại phòng có tên không trùng, sức chứa, số giường và giá niêm yết một đêm.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaLoai | int |  | PK |  |
| TenLoai | varchar(60) |  | UNIQUE |  |
| SucChua | tinyint |  |  |  |
| SoGiuong | tinyint |  |  |  |
| GiaNiemYet | decimal(12,0) |  |  |  |
| MoTa | varchar(255) | Có |  |  |

Ràng buộc:

- `CK_LoaiPhong_SucChua`: `SucChua BETWEEN 1 AND 10`
- `CK_LoaiPhong_SoGiuong`: `SoGiuong BETWEEN 1 AND 6`
- `CK_LoaiPhong_Gia`: `GiaNiemYet > 0`

### PHONG (TV2)

Mỗi phòng có số phòng không trùng, thuộc một loại, ở một tầng, có trạng thái sử dụng và trạng thái vệ sinh.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaPhong | int |  | PK |  |
| SoPhong | varchar(10) |  | UNIQUE |  |
| Tang | tinyint |  |  |  |
| MaLoai | int |  | FK LOAI_PHONG |  |
| TrangThaiSuDung | varchar(20) |  |  | Mặc định TRONG.  |
| TrangThaiVeSinh | varchar(20) |  |  | Mặc định SACH.  |

Ràng buộc:

- `CK_Phong_Tang`: `Tang BETWEEN 1 AND 50`
- `CK_Phong_SuDung`: `TrangThaiSuDung IN ('TRONG','DANG_SU_DUNG','BAO_TRI')`
- `CK_Phong_VeSinh`: `TrangThaiVeSinh IN ('SACH','CAN_DON','DANG_DON')`

### DAT_PHONG (TV3)

Mỗi đơn do một khách đứng tên, một nhân viên lập, có ngày nhận, ngày trả dự kiến và một trạng thái.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaDP | int |  | PK |  |
| MaKH | int |  | FK KHACH_HANG | Khách đứng tên đơn |
| MaNV | int |  | FK NHAN_VIEN | Nhân viên lập đơn |
| NgayDat | datetime |  |  | Mặc định CURRENT_TIMESTAMP.  |
| NgayNhanDuKien | date |  |  |  |
| NgayTraDuKien | date |  |  |  |
| TrangThai | varchar(20) |  |  | Mặc định CHO_XAC_NHAN.  |

Ràng buộc:

- `CK_DatPhong_Ngay`: `NgayTraDuKien > NgayNhanDuKien`
- `CK_DatPhong_TrangThai`: `TrangThai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_LUU_TRU','DA_TRA_PHONG','DA_HUY','KHONG_DEN')`

### CT_DAT_PHONG (TV3)

Mỗi dòng cho biết một phòng thuộc một đơn, với đơn giá đã chốt, số khách và thời điểm nhận, trả thực tế.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaCTDP | int |  | PK |  |
| MaDP | int |  | FK DAT_PHONG |  |
| MaPhong | int |  | FK PHONG |  |
| DonGia | decimal(12,0) |  |  | Giá 1 đêm, chốt tại thời điểm đặt |
| SoKhach | tinyint |  |  |  |
| ThoiDiemCheckIn | datetime | Có |  |  |
| ThoiDiemCheckOut | datetime | Có |  |  |

Ràng buộc:

- `CK_CTDatPhong_Gia`: `DonGia > 0`
- `CK_CTDatPhong_SoKhach`: `SoKhach >= 1`
- `CK_CTDatPhong_ThoiGian`: `ThoiDiemCheckOut IS NULL OR (ThoiDiemCheckIn IS NOT NULL AND ThoiDiemCheckOut >= ThoiDiemCheckIn)`

### LUU_TRU_KHACH (TV3)

Mỗi dòng cho biết một khách ở trong một phòng của một đơn.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaCTDP | int |  | PK, FK CT_DAT_PHONG |  |
| MaKH | int |  | PK, FK KHACH_HANG |  |

### HUY_PHONG (TV3)

Mỗi đơn bị hủy hoặc không đến có đúng một dòng ghi người xử lý, thời điểm, lý do và phí.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaHuy | int |  | PK |  |
| MaDP | int |  | FK DAT_PHONG, UNIQUE |  |
| MaNV | int |  | FK NHAN_VIEN |  |
| ThoiDiemHuy | datetime |  |  | Mặc định CURRENT_TIMESTAMP.  |
| LyDo | varchar(255) |  |  |  |
| PhiHuy | decimal(12,0) |  |  | Mặc định 0.  |

Ràng buộc:

- `CK_HuyPhong_Phi`: `PhiHuy >= 0`

### DICH_VU (TV4)

Mỗi dịch vụ có tên không trùng, đơn vị tính, đơn giá hiện hành và còn bán hay không.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaDV | int |  | PK |  |
| TenDV | varchar(100) |  | UNIQUE |  |
| DonViTinh | varchar(30) |  |  |  |
| DonGia | decimal(12,0) |  |  |  |
| TrangThai | varchar(20) |  |  | Mặc định DANG_BAN.  |

Ràng buộc:

- `CK_DichVu_Gia`: `DonGia >= 0`
- `CK_DichVu_TrangThai`: `TrangThai IN ('DANG_BAN','NGUNG_BAN')`

### SU_DUNG_DV (TV4)

Mỗi dòng ghi một lần phòng dùng dịch vụ, với số lượng và đơn giá lúc dùng.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaSD | int |  | PK |  |
| MaCTDP | int |  | FK CT_DAT_PHONG |  |
| MaDV | int |  | FK DICH_VU |  |
| MaNV | int |  | FK NHAN_VIEN |  |
| SoLuong | smallint |  |  |  |
| DonGia | decimal(12,0) |  |  | Giá chốt tại thời điểm sử dụng |
| ThoiDiem | datetime |  |  | Mặc định CURRENT_TIMESTAMP.  |

Ràng buộc:

- `CK_SuDungDV_SoLuong`: `SoLuong > 0`
- `CK_SuDungDV_Gia`: `DonGia >= 0`

### HOA_DON (TV4)

Mỗi đơn có tối đa một hóa đơn; các khoản tiền là số chốt lúc lập.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaHD | int |  | PK |  |
| MaDP | int |  | FK DAT_PHONG, UNIQUE |  |
| MaNV | int |  | FK NHAN_VIEN |  |
| NgayLap | datetime |  |  | Mặc định CURRENT_TIMESTAMP.  |
| TienPhong | decimal(12,0) |  |  | Mặc định 0.  |
| TienDichVu | decimal(12,0) |  |  | Mặc định 0.  |
| PhuThu | decimal(12,0) |  |  | Mặc định 0.  |
| GiamGia | decimal(12,0) |  |  | Mặc định 0.  |
| TongTien | decimal(12,0) |  |  | Mặc định 0. Số liệu chốt khi lập hóa đơn |
| TrangThai | varchar(20) |  |  | Mặc định CHUA_THANH_TOAN.  |

Ràng buộc:

- `CK_HoaDon_KhongAm`: `TienPhong >= 0 AND TienDichVu >= 0 AND PhuThu >= 0 AND GiamGia >= 0`
- `CK_HoaDon_Tong`: `TongTien = TienPhong + TienDichVu + PhuThu - GiamGia AND TongTien >= 0`
- `CK_HoaDon_TrangThai`: `TrangThai IN ('CHUA_THANH_TOAN','DA_THANH_TOAN')`

### THANH_TOAN (TV4)

Mỗi dòng là một giao dịch cọc, thanh toán hoặc hoàn tiền của một đơn.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaTT | int |  | PK |  |
| MaDP | int |  | FK DAT_PHONG |  |
| MaNV | int |  | FK NHAN_VIEN |  |
| LoaiGiaoDich | varchar(20) |  |  |  |
| SoTien | decimal(12,0) |  |  |  |
| PhuongThuc | varchar(20) |  |  |  |
| ThoiDiem | datetime |  |  | Mặc định CURRENT_TIMESTAMP.  |

Ràng buộc:

- `CK_ThanhToan_Loai`: `LoaiGiaoDich IN ('COC','THANH_TOAN','HOAN')`
- `CK_ThanhToan_SoTien`: `SoTien > 0`
- `CK_ThanhToan_PhuongThuc`: `PhuongThuc IN ('TIEN_MAT','CHUYEN_KHOAN','THE')`

### LICH_SU_DAT_PHONG (TV5)

Mỗi dòng ghi một lần đơn đổi trạng thái, ai làm và khi nào.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaLS | int |  | PK |  |
| MaDP | int |  | FK DAT_PHONG |  |
| MaNV | int | Có | FK NHAN_VIEN | NULL khi hệ thống tự xử lý |
| TrangThaiCu | varchar(20) | Có |  | NULL ở dòng tạo đơn |
| TrangThaiMoi | varchar(20) |  |  |  |
| ThoiDiem | datetime |  |  | Mặc định CURRENT_TIMESTAMP.  |

### VE_SINH (TV6)

Mỗi dòng là một lần dọn một phòng, giao cho một nhân viên, với kết quả kiểm tra.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaVS | int |  | PK |  |
| MaPhong | int |  | FK PHONG |  |
| MaNV | int |  | FK NHAN_VIEN |  |
| BatDau | datetime | Có |  | NULL khi mới phân công, chưa bắt đầu dọn |
| KetThuc | datetime | Có |  |  |
| KetQua | varchar(20) |  |  | Mặc định CHO_DON.  |

Ràng buộc:

- `CK_VeSinh_KetQua`: `KetQua IN ('CHO_DON','DANG_DON','DAT','KHONG_DAT')`
- `CK_VeSinh_ThoiGian`: `KetThuc IS NULL OR (BatDau IS NOT NULL AND KetThuc >= BatDau)`
- `CK_VeSinh_HoanTat`: `(KetQua IN ('DAT','KHONG_DAT')) = (KetThuc IS NOT NULL)`

### BAO_TRI (TV6)

Mỗi phiếu khóa một phòng trong một khoảng ngày để sửa chữa, có người phụ trách và chi phí.

| Cột | Kiểu | NULL | Khóa | Ghi chú |
|---|---|:-:|---|---|
| MaBT | int |  | PK |  |
| MaPhong | int |  | FK PHONG |  |
| MaNV | int |  | FK NHAN_VIEN |  |
| TuNgay | date |  |  |  |
| DenNgay | date |  |  | Phòng bị khóa đến hết ngày này |
| NoiDung | varchar(255) |  |  |  |
| ChiPhi | decimal(12,0) |  |  | Mặc định 0.  |
| TrangThai | varchar(20) |  |  | Mặc định CHO_XU_LY.  |

Ràng buộc:

- `CK_BaoTri_Ngay`: `DenNgay >= TuNgay`
- `CK_BaoTri_ChiPhi`: `ChiPhi >= 0`
- `CK_BaoTri_TrangThai`: `TrangThai IN ('CHO_XU_LY','DANG_XU_LY','HOAN_TAT','HUY')`
