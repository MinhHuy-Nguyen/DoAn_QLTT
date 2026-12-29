import { Router } from 'express';
import { chi } from '../xac-thuc.js';
import { chu, id, luaChon, ma, ngay, rong, tien, z } from '../kiem-tra.js';

const r = Router();
const bp = chi('QUAN_LY', 'BUONG_PHONG');

r.get('/ve-sinh', bp, async (req, res) => {
  const [canDon, ganDay, nhanVien] = await Promise.all([
    req.db.chay('SELECT * FROM vw_PhongCanDon ORDER BY CoKhachDenHomNay DESC, SoPhong'),
    req.db.chay(`SELECT vs.*, p.SoPhong, nv.HoTen AS NguoiDon FROM VE_SINH vs JOIN PHONG p ON p.MaPhong = vs.MaPhong JOIN NHAN_VIEN nv ON nv.MaNV = vs.MaNV
      WHERE vs.KetThuc IS NOT NULL ORDER BY vs.KetThuc DESC LIMIT 20`),
    req.db.chay("SELECT MaNV, HoTen FROM NHAN_VIEN WHERE ChucVu = 'BUONG_PHONG' AND TrangThai = 'DANG_LAM' ORDER BY HoTen"),
  ]);
  res.json({ canDon, ganDay, nhanVien });
});
r.post('/ve-sinh', bp, async (req, res) => {
  const d = z.object({ MaPhong: ma('Phòng'), MaNV: ma('Nhân viên') }).parse(req.body);
  await req.db.goi('sp_PhanCongVeSinh', d.MaPhong, d.MaNV);
  res.status(201).json({ ok: true });
});
r.post('/ve-sinh/tu-dong', bp, async (req, res) => res.json((await req.db.goi('sp_TuDongPhanCongVeSinh'))[0]));
r.post('/ve-sinh/:id/ket-qua', bp, async (req, res) => {
  const { KetQua } = z.object({ KetQua: luaChon('Kết quả', ['DANG_DON', 'DAT', 'KHONG_DAT']) }).parse(req.body);
  await req.db.goi('sp_CapNhatVeSinh', id(req), KetQua);
  res.json({ ok: true });
});

r.get('/bao-tri', bp, async (req, res) => res.json(await req.db.chay(
  "SELECT * FROM vw_LichBaoTri ORDER BY FIELD(TrangThai, 'DANG_XU_LY', 'CHO_XU_LY', 'HOAN_TAT', 'HUY'), TuNgay DESC LIMIT 200")));
r.post('/bao-tri', bp, async (req, res) => {
  const d = z.object({ MaPhong: ma('Phòng'), TuNgay: ngay('từ ngày'), DenNgay: ngay('đến ngày'), NoiDung: chu('nội dung', 255), ChiPhi: tien('Chi phí').default(0) }).parse(req.body);
  await req.db.goi('sp_TaoPhieuBaoTri', d.MaPhong, req.nguoiDung.MaNV, d.TuNgay, d.DenNgay, d.NoiDung, d.ChiPhi);
  res.status(201).json({ ok: true });
});
r.post('/bao-tri/:id/hoan-tat', bp, async (req, res) => {
  const { ChiPhi } = z.object({ ChiPhi: rong(tien('Chi phí')) }).parse(req.body ?? {});
  await req.db.goi('sp_HoanTatBaoTri', id(req), ChiPhi);
  res.json({ ok: true });
});
r.post('/bao-tri/:id/huy', bp, async (req, res) => { await req.db.goi('sp_HuyBaoTri', id(req)); res.json({ ok: true }); });
export default r;
