# 1. Phân tích bài toán

## Bài toán

Khách sạn 20 phòng ghi đặt phòng, dịch vụ và thu tiền trên sổ hoặc bảng tính rời. Hậu quả thường gặp: một phòng bị giữ cho hai khách, lễ tân giao phòng chưa dọn, quên tính dịch vụ, cuối tháng không khớp doanh thu.

**Mục tiêu:** một CSDL chung cho toàn bộ vòng đời của đơn, từ lúc đặt đến khi phòng được dọn xong; CSDL tự chặn thao tác sai quy tắc.

**Người dùng:** quản lý, lễ tân, buồng phòng, kế toán. Khách không dùng trực tiếp hệ thống.

**Ngoài phạm vi:** khách tự đặt qua web, cổng thanh toán trực tuyến, hóa đơn điện tử, kết nối kênh bán phòng.

## Quy trình

```mermaid
flowchart TD
  A[Khách yêu cầu đặt phòng] --> B{Còn phòng trống?}
  B -- Không --> A2[Đổi ngày hoặc loại phòng] --> B
  B -- Có --> C[Tạo đơn: Chờ xác nhận]
  C --> D[Thu cọc tối thiểu 30%] --> E[Xác nhận đơn]
  E --> F{Khách đến?}
  F -- Hủy --> H[Tính phí hủy, hoàn phần cọc dư]
  F -- Không đến --> K[Khách không đến, thu 1 đêm]
  F -- Đến --> G{Phòng sạch và trống?}
  G -- Không --> V[Dọn phòng] --> G
  G -- Có --> I[Nhận phòng] --> J[Dùng dịch vụ]
  J --> L[Lập hóa đơn] --> M[Thanh toán đủ] --> N[Trả phòng] --> O[Phòng: Cần dọn]
```

## Trạng thái đơn đặt phòng

```mermaid
stateDiagram-v2
  [*] --> CHO_XAC_NHAN
  CHO_XAC_NHAN --> DA_XAC_NHAN: đủ cọc
  CHO_XAC_NHAN --> DA_HUY: hủy hoặc quá ngày nhận
  DA_XAC_NHAN --> DANG_LUU_TRU: nhận phòng
  DA_XAC_NHAN --> DA_HUY: hủy
  DA_XAC_NHAN --> KHONG_DEN: quá ngày nhận
  DANG_LUU_TRU --> DA_TRA_PHONG: hóa đơn đã trả đủ
```

## Trạng thái phòng

Phòng có hai trạng thái độc lập: **sử dụng** và **vệ sinh**.

```mermaid
stateDiagram-v2
  state "Sử dụng" as SD {
    [*] --> TRONG
    TRONG --> DANG_SU_DUNG: nhận phòng
    DANG_SU_DUNG --> TRONG: trả phòng
    TRONG --> BAO_TRI: đến lịch bảo trì
    BAO_TRI --> TRONG: đóng phiếu
  }
  state "Vệ sinh" as VS {
    [*] --> SACH
    SACH --> CAN_DON: trả phòng, xong bảo trì, báo dọn
    CAN_DON --> DANG_DON: bắt đầu dọn
    DANG_DON --> SACH: đạt
    DANG_DON --> CAN_DON: không đạt
  }
```

## Use case và ma trận phân quyền

```mermaid
flowchart LR
  QL((Quản lý)); LT((Lễ tân)); KT((Kế toán)); BP((Buồng phòng))
  LT --- U1([Quản lý khách hàng]); LT --- U2([Đặt, xác nhận, đổi, hủy]); LT --- U3([Nhận, trả phòng]); LT --- U4([Ghi dịch vụ]); LT --- U5([Hóa đơn, thu tiền])
  KT --- U5; KT --- U6([Báo cáo])
  BP --- U7([Vệ sinh]); BP --- U8([Bảo trì])
  QL --- U6; QL --- U9([Phòng, giá, danh mục dịch vụ]); QL --- U10([Nhân viên, tài khoản]); QL --- U11([Sao lưu, phục hồi])
```

Quản lý làm được mọi use case. X: toàn quyền, Đ: chỉ đọc.

| Chức năng | Quản lý | Lễ tân | Kế toán | Buồng phòng |
|---|:-:|:-:|:-:|:-:|
| Khách hàng (gồm nhập, xuất CSV) | X | X | Đ | |
| Đặt, đổi, hủy, nhận, trả phòng | X | X | Đ | |
| Ghi dịch vụ cho phòng | X | X | Đ | |
| Hóa đơn, thanh toán | X | X | X | |
| Tình trạng phòng | X | Đ | Đ | Đ, không thấy tên khách |
| Phòng, loại phòng, giá, danh mục dịch vụ | X | Đ | Đ | |
| Vệ sinh, bảo trì | X | báo cần dọn | | X |
| Báo cáo | X | | X | |
| Nhân viên, tài khoản, sao lưu | X | | | |

## Quy tắc nghiệp vụ

| # | Quy tắc | Nơi thực thi |
|---|---|---|
| 1 | Ngày trả sau ngày nhận | `CK_DatPhong_Ngay` |
| 2 | Hai đơn trùng khi nhận A < trả B và nhận B < trả A; bỏ qua đơn hủy, không đến | `fn_KiemTraPhongTrong`, `trg_CTDatPhong_ChongTrung`, `trg_DatPhong_KiemTraDoiNgay` |
| 3 | Số khách không vượt sức chứa | `trg_CTDatPhong_ChongTrung` |
| 4 | Tính tiền tối thiểu 1 đêm | `fn_SoDem` |
| 5 | Hủy đơn chưa xác nhận: miễn phí. Hủy đơn đã xác nhận trước giờ nhận (14:00) từ 48 giờ: miễn phí; muộn hơn: 1 đêm | `fn_TinhPhiHuy` |
| 6 | Không xóa đơn | `trg_DatPhong_KhongXoa` |
| 7 | Chỉ trả phòng khi đã thanh toán đủ | `sp_CheckOut` |
| 8 | Chỉ nhận phòng với đơn đã xác nhận, phòng trống và sạch | `sp_CheckIn` |
| 9 | Dịch vụ chỉ thêm khi đang lưu trú | `trg_SuDungDV_KiemTra` |

**Điểm bổ sung so với bản phân công, nhóm cần chốt lại:**

- Cọc tối thiểu 30% tiền phòng mới xác nhận được đơn.
- Phụ thu trả muộn so với 12:00: đến 15:00 là 30%, đến 18:00 là 50%, sau đó 100% giá một đêm; mỗi ngày quá hạn cộng thêm 100%.
- Đơn được giữ đến 12:00 hôm sau ngày nhận, nên khách đến sau nửa đêm vẫn nhận được phòng. Quá giờ đó: đơn đã xác nhận thành Khách không đến và chịu phí 1 đêm; đơn chưa xác nhận thì hủy miễn phí và hoàn cọc.
- Trả sớm vẫn tính đủ số đêm đã đặt, trừ khi lễ tân đổi ngày trả trước.
- Một đơn nhiều phòng nhận và trả cùng lúc, dùng chung một hóa đơn.
- Phòng đang bảo trì vẫn đặt được cho khoảng ngày sau khi phiếu bảo trì kết thúc.
