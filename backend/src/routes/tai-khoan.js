import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { csdl } from '../csdl.js';
import { LoiApi } from '../loi.js';
import { batBuocDangNhap, kyToken, timTaiKhoan } from '../xac-thuc.js';
import { z, chu, matKhau } from '../kiem-tra.js';

export const matKhauMoi = z.string({ error: 'Hãy nhập mật khẩu.' }).min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Mật khẩu quá dài.')
  .refine((v) => /\p{L}/u.test(v) && /\d/.test(v), 'Mật khẩu cần có cả chữ và số.');

const r = Router();
const chanDoMatKhau = rateLimit({
  windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { loi: 'Bạn đã nhập sai quá nhiều lần, hãy thử lại sau 15 phút.' },
});
const bamGia = bcrypt.hashSync('khong-ton-tai', 10);

r.post('/dang-nhap', chanDoMatKhau, async (req, res) => {
  const { TenDangNhap, MatKhau } = z.object({ TenDangNhap: chu('tên đăng nhập', 50), MatKhau: matKhau('mật khẩu') }).parse(req.body);
  const tk = await timTaiKhoan(TenDangNhap);
  const dung = await bcrypt.compare(MatKhau, tk?.MatKhauHash ?? bamGia);
  if (!tk || !dung) throw new LoiApi(401, 'Tên đăng nhập hoặc mật khẩu không đúng.');
  if (tk.TrangThai !== 'HOAT_DONG') throw new LoiApi(403, 'Tài khoản đã bị khóa, hãy liên hệ quản lý.');
  res.json({ token: kyToken(tk), nguoiDung: { TenDangNhap: tk.TenDangNhap, HoTen: tk.HoTen, VaiTro: tk.VaiTro, MaNV: tk.MaNV } });
});

r.get('/toi', batBuocDangNhap, (req, res) => res.json(req.nguoiDung));

r.post('/doi-mat-khau', batBuocDangNhap, async (req, res) => {
  const { MatKhauCu, MatKhauMoi } = z.object({ MatKhauCu: matKhau('mật khẩu cũ'), MatKhauMoi: matKhauMoi }).parse(req.body);
  const tk = await timTaiKhoan(req.nguoiDung.TenDangNhap);
  if (!(await bcrypt.compare(MatKhauCu, tk.MatKhauHash))) throw new LoiApi(400, 'Mật khẩu cũ không đúng.');
  const MatKhauHash = await bcrypt.hash(MatKhauMoi, 10);
  await csdl('DANG_NHAP').chay('UPDATE TAI_KHOAN SET MatKhauHash = ? WHERE TenDangNhap = ?', [MatKhauHash, tk.TenDangNhap]);
  res.json({ token: kyToken({ ...tk, MatKhauHash }) }); // phiên hiện tại dùng tiếp, các phiên khác hết hạn
});
export default r;
