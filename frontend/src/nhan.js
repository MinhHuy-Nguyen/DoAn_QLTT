export const VAI_TRO = { QUAN_LY: 'Quản lý', LE_TAN: 'Lễ tân', BUONG_PHONG: 'Buồng phòng', KE_TOAN: 'Kế toán' };
// [nhãn, tông màu]
export const DON = {
  CHO_XAC_NHAN: ['Chờ xác nhận', 'vang'], DA_XAC_NHAN: ['Đã xác nhận', 'xanh'], DANG_LUU_TRU: ['Đang lưu trú', 'dam'],
  DA_TRA_PHONG: ['Đã trả phòng', 'xam'], DA_HUY: ['Đã hủy', 'do'], KHONG_DEN: ['Khách không đến', 'do'],
};
export const SU_DUNG = { TRONG: ['Trống', 'xanh'], DANG_SU_DUNG: ['Đang có khách', 'dam'], BAO_TRI: ['Bảo trì', 'do'] };
export const VE_SINH_PHONG = { SACH: ['Sạch', 'xanh'], CAN_DON: ['Cần dọn', 'vang'], DANG_DON: ['Đang dọn', 'vang'] };
export const KET_QUA_DON = { CHO_DON: ['Chờ dọn', 'vang'], DANG_DON: ['Đang dọn', 'dam'], DAT: ['Đạt', 'xanh'], KHONG_DAT: ['Không đạt', 'do'] };
export const BAO_TRI = { CHO_XU_LY: ['Chờ đến lịch', 'vang'], DANG_XU_LY: ['Đang xử lý', 'dam'], HOAN_TAT: ['Hoàn tất', 'xanh'], HUY: ['Đã hủy', 'xam'] };
export const HOA_DON = { CHUA_THANH_TOAN: ['Chưa thanh toán đủ', 'vang'], DA_THANH_TOAN: ['Đã thanh toán', 'xanh'] };
export const GIAO_DICH = { COC: 'Đặt cọc', THANH_TOAN: 'Thanh toán', HOAN: 'Hoàn tiền' };
export const PHUONG_THUC = { TIEN_MAT: 'Tiền mặt', CHUYEN_KHOAN: 'Chuyển khoản', THE: 'Thẻ' };

const soVN = new Intl.NumberFormat('vi-VN');
export const so = (n) => soVN.format(n ?? 0);
export const tien = (n) => `${so(n)} đ`;
export const ngay = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');
export const ngayGio = (s) => (s ? `${s.slice(11, 16)} ${ngay(s)}` : '');
export const congNgay = (s, n) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const homNay = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
export const soDem = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
