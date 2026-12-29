import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { chi } from '../xac-thuc.js';
import { LoiApi } from '../loi.js';
import { chu, id, luaChon, rong, VAI_TRO, z } from '../kiem-tra.js';
import { matKhauMoi } from './tai-khoan.js';

const r = Router();
r.use(chi('QUAN_LY'));
const mauNV = z.object({
  HoTen: chu('họ tên', 100), ChucVu: luaChon('Chức vụ', VAI_TRO),
  SDT: z.string({ error: 'Hãy nhập số điện thoại.' }).trim().regex(/^\+?[0-9 ]{8,18}$/, 'Số điện thoại không hợp lệ.'),
  Email: rong(z.string().trim().max(120).pipe(z.email('Email không hợp lệ.'))), TrangThai: luaChon('Trạng thái', ['DANG_LAM', 'NGHI_VIEC']).default('DANG_LAM'),
});

r.get('/', async (req, res) => res.json(await req.db.chay(
  `SELECT nv.*, tk.TenDangNhap, tk.VaiTro, tk.TrangThai AS TrangThaiTK FROM NHAN_VIEN nv LEFT JOIN TAI_KHOAN tk ON tk.MaNV = nv.MaNV ORDER BY nv.TrangThai, nv.MaNV`)));
r.post('/', async (req, res) => {
  const kq = await req.db.chay('INSERT INTO NHAN_VIEN SET ?', [mauNV.parse(req.body)]);
  res.status(201).json({ MaNV: kq.insertId });
});
r.put('/:id', async (req, res) => {
  const nv = mauNV.parse(req.body);
  if (id(req) === req.nguoiDung.MaNV && nv.TrangThai === 'NGHI_VIEC') throw new LoiApi(400, 'Bạn không thể tự cho mình nghỉ việc.');
  const kq = await req.db.chay('UPDATE NHAN_VIEN SET ? WHERE MaNV = ?', [nv, id(req)]);
  if (!kq.affectedRows) throw new LoiApi(404, 'Không tìm thấy nhân viên.');
  res.json({ ok: true });
});
r.post('/:id/tai-khoan', async (req, res) => {
  const t = z.object({
    TenDangNhap: z.string({ error: 'Hãy nhập tên đăng nhập.' }).trim().regex(/^[a-z0-9._]{4,50}$/, 'Tên đăng nhập gồm 4 đến 50 chữ thường không dấu, số, dấu chấm hoặc gạch dưới.'),
    MatKhau: matKhauMoi, VaiTro: luaChon('Vai trò', VAI_TRO),
  }).parse(req.body);
  const nv = await req.db.mot('SELECT TrangThai FROM NHAN_VIEN WHERE MaNV = ?', [id(req)]);
  if (nv?.TrangThai !== 'DANG_LAM') throw new LoiApi(400, 'Chỉ tạo tài khoản cho nhân viên đang làm việc.');
  await req.db.chay('INSERT INTO TAI_KHOAN SET ?', [{ TenDangNhap: t.TenDangNhap, MatKhauHash: await bcrypt.hash(t.MatKhau, 10), VaiTro: t.VaiTro, MaNV: id(req) }]);
  res.status(201).json({ ok: true });
});
r.put('/:id/tai-khoan', async (req, res) => {
  const t = z.object({ VaiTro: luaChon('Vai trò', VAI_TRO), TrangThai: luaChon('Trạng thái', ['HOAT_DONG', 'KHOA']), MatKhau: rong(matKhauMoi) }).parse(req.body);
  if (id(req) === req.nguoiDung.MaNV && (t.TrangThai === 'KHOA' || t.VaiTro !== 'QUAN_LY')) throw new LoiApi(400, 'Bạn không thể tự khóa hoặc hạ quyền tài khoản của mình.');
  const thayDoi = { VaiTro: t.VaiTro, TrangThai: t.TrangThai };
  if (t.MatKhau) thayDoi.MatKhauHash = await bcrypt.hash(t.MatKhau, 10);
  const kq = await req.db.chay('UPDATE TAI_KHOAN SET ? WHERE MaNV = ?', [thayDoi, id(req)]);
  if (!kq.affectedRows) throw new LoiApi(404, 'Nhân viên chưa có tài khoản.');
  res.json({ ok: true });
});
export default r;
