# 4. Kiểm thử

Các ca "API" chạy tự động bằng `docker compose exec backend npm test`. Các ca "SQL" chạy tay trên MySQL. Tất cả đều đạt ở lần chạy gần nhất.

| Mảng | Trường hợp đúng | Trường hợp sai phải bị chặn | Cách chạy |
|---|---|---|---|
| Đăng nhập, phân quyền | 4 vai trò đăng nhập được; đổi mật khẩu thì phiên cũ hết hạn | Sai mật khẩu; không có token; buồng phòng xem khách; lễ tân xem báo cáo; kế toán tạo đơn | API |
| Quyền trong MySQL | | app_letan đọc TAI_KHOAN, sửa HOA_DON; app_buongphong đọc KHACH_HANG; app_ketoan hủy đơn; app_quanly xóa DICH_VU | SQL |
| Khách hàng | Thêm, nhập CSV (dấu phẩy hoặc chấm phẩy), xuất CSV | Trùng CCCD; số điện thoại sai; ngày 31/02; ngày sinh tương lai | API |
| Nhân viên | Cho nghỉ việc thì khóa tài khoản | Mở lại tài khoản người đã nghỉ | API |
| Phòng | Phòng bảo trì không có trong kết quả trống; đổi giá không ảnh hưởng đơn cũ | Trùng số phòng; sửa loại phòng trùng tên thì giá giữ nguyên | API |
| Đặt phòng | Nhận đúng ngày khách trước trả; 10 yêu cầu đồng thời chỉ 1 thành công | Trùng ngày; quá sức chứa; ngày trả bằng ngày nhận; ngày quá khứ; đổi ngày đè đơn khác | API |
| Hủy | Đơn chưa xác nhận miễn phí và hoàn đủ cọc; đơn đã xác nhận: trước 48 giờ miễn phí, muộn thu 1 đêm | Hủy lần hai; xóa đơn | API, SQL |
| Nhận phòng | Đơn đã xác nhận, phòng sạch | Chưa xác nhận; thiếu cọc; phòng chưa dọn | API |
| Dịch vụ, hóa đơn | Tổng khớp tính tay | Thêm dịch vụ khi chưa nhận phòng; dịch vụ ngừng bán | API, SQL |
| Trả phòng | Đủ tiền thì trả được, phòng chuyển Cần dọn, kể cả khi đang dọn dở | Chưa có hóa đơn; hóa đơn cũ; chưa trả đủ; thu quá số còn lại | API |
| Vệ sinh | Chờ, đang dọn, đạt, không đạt | Nhảy bước; báo sạch khi chưa dọn | API, SQL |
| Bảo trì | Khóa phòng, mở lại, tự khóa khi đến lịch | Trùng đơn đặt | API, SQL |
| Đơn quá hạn | Không đến thu 1 đêm, hoàn cọc dư | Khách đến 00:30 không bị tính là không đến | SQL |
| Báo cáo | Tổng khớp hóa đơn; tiền phòng và dịch vụ khớp từng loại | | API |
| Sao lưu | Phục hồi về đúng thời điểm, trigger và quyền vẫn chạy | Tên tệp không hợp lệ | API |
