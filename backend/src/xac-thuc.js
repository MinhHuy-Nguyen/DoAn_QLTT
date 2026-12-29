import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { cauHinh } from './cau-hinh.js';
import { csdl } from './csdl.js';
import { LoiApi } from './loi.js';

const db = csdl('DANG_NHAP');
export const timTaiKhoan = (ten) =>
  db.mot(`SELECT tk.*, nv.HoTen FROM TAI_KHOAN tk JOIN NHAN_VIEN nv ON nv.MaNV = tk.MaNV WHERE tk.TenDangNhap = ?`, [ten]);

// Dấu vết của mật khẩu trong token: đổi mật khẩu thì mọi phiên cũ hết hạn.
const dauVet = (tk) => createHash('sha256').update(tk.MatKhauHash).digest('hex').slice(0, 16);
export const kyToken = (tk) => jwt.sign({ sub: tk.TenDangNhap, mk: dauVet(tk) }, cauHinh.jwtSecret, { expiresIn: '8h', algorithm: 'HS256' });

/** Kiểm tra token, và đọc lại tài khoản mỗi lần để việc khóa hay đổi vai trò có hiệu lực ngay. */
export async function batBuocDangNhap(req, res, next) {
  const [loai, token] = (req.headers.authorization ?? '').split(' ');
  let noiDung;
  try {
    if (loai !== 'Bearer') throw new Error();
    noiDung = jwt.verify(token, cauHinh.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new LoiApi(401, 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.');
  }
  const tk = await timTaiKhoan(noiDung.sub);
  if (!tk || tk.TrangThai !== 'HOAT_DONG') throw new LoiApi(401, 'Tài khoản đã bị khóa hoặc không còn tồn tại.');
  if (noiDung.mk !== dauVet(tk)) throw new LoiApi(401, 'Mật khẩu đã được đổi, hãy đăng nhập lại.');
  req.nguoiDung = { TenDangNhap: tk.TenDangNhap, HoTen: tk.HoTen, VaiTro: tk.VaiTro, MaNV: tk.MaNV };
  req.db = csdl(tk.VaiTro);
  next();
}

export const chi = (...vaiTro) => (req, res, next) => {
  if (!vaiTro.includes(req.nguoiDung.VaiTro)) throw new LoiApi(403, 'Vai trò của bạn không được dùng chức năng này.');
  next();
};
