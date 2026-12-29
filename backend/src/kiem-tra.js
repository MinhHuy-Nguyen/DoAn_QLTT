import { z } from 'zod';

z.config(z.locales.vi()); // thông báo mặc định bằng tiếng Việt
export { z };
export const VAI_TRO = ['QUAN_LY', 'LE_TAN', 'BUONG_PHONG', 'KE_TOAN'];

export const so = (ten) => z.coerce.number({ error: `${ten} không hợp lệ.` }).int(`${ten} phải là số nguyên.`);
export const ma = (ten = 'Mã') => so(ten).positive(`${ten} không hợp lệ.`);
export const tien = (ten) => so(ten).min(0, `${ten} không được âm.`).max(999_999_999_999, `${ten} quá lớn.`);
export const chu = (ten, dai) => z.string({ error: `Hãy nhập ${ten}.` }).trim().min(1, `Hãy nhập ${ten}.`).max(dai, `${ten} tối đa ${dai} ký tự.`);
/** Mật khẩu giữ nguyên khoảng trắng ở hai đầu, không trim như các ô chữ khác. */
export const matKhau = (ten) => z.string({ error: `Hãy nhập ${ten}.` }).min(1, `Hãy nhập ${ten}.`).max(200, `${ten} quá dài.`);
export const ngay = (ten) =>
  z.string({ error: `Hãy chọn ${ten}.` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${ten} phải theo dạng YYYY-MM-DD.`)
    .refine((v) => { const d = new Date(`${v}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v); }, `${ten} không tồn tại.`);
export const luaChon = (ten, ds) => z.enum(ds, { error: `${ten} không hợp lệ.` });
const homNay = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
const rong = (kieu) => z.preprocess((v) => (v === '' || v === undefined ? null : v), kieu.nullable());

export const mauKhachHang = z.object({
  HoTen: chu('họ tên', 100),
  CCCD_HoChieu: z.string({ error: 'Hãy nhập CCCD/hộ chiếu.' }).trim().regex(/^[A-Za-z0-9]{6,20}$/, 'CCCD/hộ chiếu gồm 6 đến 20 chữ hoặc số.').transform((v) => v.toUpperCase()),
  SDT: z.string({ error: 'Hãy nhập số điện thoại.' }).trim().regex(/^\+?[0-9 ]{8,18}$/, 'Số điện thoại không hợp lệ.'),
  Email: rong(z.string().trim().max(120, 'Email quá dài.').pipe(z.email('Email không hợp lệ.'))),
  QuocTich: rong(z.string().trim().max(50, 'Quốc tịch quá dài.')).transform((v) => v ?? 'Việt Nam'),
  NgaySinh: rong(ngay('ngày sinh').refine((v) => v <= homNay(), 'Ngày sinh không được ở tương lai.')),
});
export { rong };
export const id = (req, ten = 'id') => ma().parse(req.params[ten]);
