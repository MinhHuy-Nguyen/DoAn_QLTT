# Quản lý đặt phòng và vận hành khách sạn

Đồ án môn IE103 Quản lý Thông tin. Backend Node.js (Express), frontend React, cơ sở dữ liệu MySQL 8.4, chạy bằng Docker.

## Chạy

Cần cài [Docker Desktop](https://www.docker.com/products/docker-desktop/) một lần. Trên Windows, giải nén toàn bộ tệp zip rồi bấm đúp:

| Tệp | Tác dụng |
|---|---|
| `CHAY.bat` | Mở Docker Desktop nếu chưa mở, khởi động phần mềm, rồi mở trình duyệt |
| `TAT.bat` | Tắt phần mềm, giữ nguyên dữ liệu |
| `LAM-MOI-DU-LIEU.bat` | Hỏi lại, rồi XÓA dữ liệu đã nhập lẫn bản sao lưu và nạp lại dữ liệu mẫu theo ngày hôm nay |

Lần đầu cần Internet và mất vài phút. Nếu Windows hiện cảnh báo màu xanh, chọn **More info** rồi **Run anyway**.

Cách dùng lệnh, cho mọi hệ điều hành: mở Docker Desktop, rồi trong thư mục này chạy lệnh dưới và mở <http://localhost:8080>.

```bash
docker compose up -d --build
```

| Tài khoản | Vai trò | Làm được gì |
|---|---|---|
| `quanly` | Quản lý | Tất cả |
| `letan` | Lễ tân | Khách hàng, đặt, hủy, nhận, trả phòng, dịch vụ, hóa đơn, thu tiền |
| `ketoan` | Kế toán | Xem đơn, lập hóa đơn, thu tiền, báo cáo |
| `buongphong` | Buồng phòng | Vệ sinh, bảo trì; không xem được khách và tiền |

Mật khẩu của mọi tài khoản mẫu: `Khachsan@123`.

```bash
docker compose down        # dừng, giữ dữ liệu
docker compose down -v     # dừng và XÓA dữ liệu lẫn bản sao lưu; lần chạy sau nạp lại dữ liệu mẫu
```

Ngày trong dữ liệu mẫu tính theo ngày khởi tạo. **Trước buổi demo nên bấm `LAM-MOI-DU-LIEU.bat`, hoặc chạy `down -v` rồi `up` lại,** để có khách đến và đi đúng hôm đó. Tệp SQL trong `database/init` cũng chỉ chạy khi khởi tạo, nên sửa SQL xong phải `down -v`.

Trùng cổng thì chép `.env.example` thành `.env` và đổi `WEB_PORT` hoặc `DB_PORT`.

## Mở bằng MySQL Workbench

Host `127.0.0.1`, cổng `3307`, user `root`, mật khẩu `Root_Db#2026`, schema `qlks`.

## Kịch bản demo (khoảng 5 phút)

1. `letan`: Tổng quan, xem sơ đồ phòng và khách đến hôm nay.
2. Tạo đơn: chọn ngày, chọn phòng sẵn sàng, chọn khách. Thu cọc 30%, xác nhận, nhận phòng.
3. Thêm dịch vụ, lập hóa đơn, thu tiền, trả phòng, in hóa đơn. Phòng chuyển sang Cần dọn.
4. Mở đơn của phòng 102 đến hôm nay: không nhận phòng được vì phòng chưa dọn.
5. Hủy một đơn đã xác nhận, nhận phòng hôm nay: hệ thống báo phí 1 đêm. Đơn chưa xác nhận thì hủy miễn phí.
6. `buongphong`: tự động phân công, bắt đầu dọn, Đạt. Tạo phiếu bảo trì.
7. `quanly`: năm báo cáo, xuất CSV, sao lưu rồi phục hồi.

## Cấu trúc

```
database/init/       01 bảng, 02 dữ liệu mẫu, 03 hàm, 04 trigger, 05 thủ tục + cursor + event, 06 view, 07 phân quyền
database/truy_van/   Câu truy vấn của từng thành viên (TV1 đến TV6)
database/kiem_thu/   Đối chiếu công thức với tính tay
database/cong_cu/    Chương trình sinh dữ liệu mẫu
backend/             API; test/ là kiểm thử tích hợp
frontend/            Giao diện React
docs/                Phân tích, thiết kế CSDL, xử lý thông tin, kiểm thử
```

## Kiểm thử

```bash
docker compose exec backend npm test
```

Bài kiểm thử ghi dữ liệu thật vào CSDL, cần dữ liệu mới khởi tạo. Chạy xong dùng `docker compose down -v` để làm sạch.

## Giới hạn

Mật khẩu trong `docker-compose.yml` và `07_phan_quyen.sql` chỉ dành cho máy học tập. Trước khi đưa lên mạng phải đổi mật khẩu, đặt `JWT_SECRET` và dùng HTTPS.
