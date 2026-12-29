import { Router } from 'express';
import { chi } from '../xac-thuc.js';
import { LoiApi } from '../loi.js';
import { guiCsv } from '../csv.js';
import { chu, id, luaChon, ma, ngay, rong, so, tien, z } from '../kiem-tra.js';

const r = Router();
const xem = chi('QUAN_LY', 'LE_TAN', 'KE_TOAN');
const leTan = chi('QUAN_LY', 'LE_TAN');
const TRANG_THAI = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_LUU_TRU', 'DA_TRA_PHONG', 'DA_HUY', 'KHONG_DEN'];
r.use(xem);

function locDon(query) {
  const q = z.object({
    q: z.string().trim().max(100, 'Từ khóa tối đa 100 ký tự.').default(''), trangThai: rong(luaChon('Trạng thái', TRANG_THAI)),
    tu: rong(ngay('Từ ngày')), den: rong(ngay('Đến ngày')), trang: so('Trang').min(1).default(1),
  }).parse(query);
  const dk = ['1 = 1'], ts = [];
  if (q.q) {
    const like = `%${q.q.replace(/[\\%_]/g, '\\$&')}%`;
    dk.push('(kh.HoTen LIKE ? OR kh.SDT LIKE ? OR dp.MaDP = ?)');
    ts.push(like, like, /^#?\d{1,9}$/.test(q.q) ? Number(q.q.replace('#', '')) : 0);
  }
  if (q.trangThai) { dk.push('dp.TrangThai = ?'); ts.push(q.trangThai); }
  if (q.tu) { dk.push('dp.NgayNhanDuKien >= ?'); ts.push(q.tu); }
  if (q.den) { dk.push('dp.NgayNhanDuKien <= ?'); ts.push(q.den); }
  return { q, tu: `FROM DAT_PHONG dp JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH WHERE ${dk.join(' AND ')}`, ts };
}

r.get('/', async (req, res) => {
  const { q, tu, ts } = locDon(req.query);
  const { tong } = await req.db.mot(`SELECT COUNT(*) AS tong ${tu}`, ts);
  // Lấy mã đơn của trang trước, rồi mới tính tiền cho đúng các đơn đó.
  const dong = await req.db.chay(
    `SELECT v.* FROM vw_DonDatPhong v JOIN (SELECT dp.MaDP ${tu} ORDER BY dp.MaDP DESC LIMIT 20 OFFSET ?) t ON t.MaDP = v.MaDP ORDER BY v.MaDP DESC`,
    [...ts, (q.trang - 1) * 20]);
  res.json({ dong, tong, moiTrang: 20 });
});

r.get('/xuat', async (req, res) => {
  const { tu, ts } = locDon(req.query);
  const cot = ['MaDP', 'HoTen', 'SDT', 'NgayDat', 'NgayNhanDuKien', 'NgayTraDuKien', 'SoDem', 'DanhSachPhong', 'TrangThai', 'TongPhaiTra', 'DaThu', 'ConPhaiTra'];
  guiCsv(res, 'don-dat-phong.csv', await req.db.chay(`SELECT * FROM vw_DonDatPhong WHERE MaDP IN (SELECT dp.MaDP ${tu}) ORDER BY MaDP`, ts), cot);
});

r.get('/hoa-don', async (req, res) => {
  const q = z.object({ trangThai: rong(luaChon('Trạng thái', ['CHUA_THANH_TOAN', 'DA_THANH_TOAN'])), trang: so('Trang').min(1).default(1) }).parse(req.query);
  const dk = q.trangThai ? 'WHERE hd.TrangThai = ?' : '', ts = q.trangThai ? [q.trangThai] : [];
  const { tong } = await req.db.mot(`SELECT COUNT(*) AS tong FROM HOA_DON hd ${dk}`, ts);
  const dong = await req.db.chay(
    `SELECT hd.*, kh.HoTen FROM HOA_DON hd JOIN DAT_PHONG dp ON dp.MaDP = hd.MaDP JOIN KHACH_HANG kh ON kh.MaKH = dp.MaKH
     ${dk} ORDER BY hd.NgayLap DESC, hd.MaHD DESC LIMIT 20 OFFSET ?`, [...ts, (q.trang - 1) * 20]);
  res.json({ dong, tong, moiTrang: 20 });
});

r.get('/:id', async (req, res) => {
  const maDP = id(req);
  const don = await req.db.mot(
    `SELECT v.*, kh.CCCD_HoChieu, kh.Email, kh.QuocTich, nv.HoTen AS NguoiLap, fn_CocToiThieu(v.MaDP) AS CocToiThieu,
            fn_TinhPhiHuy(v.MaDP, NOW()) AS PhiHuyHienTai, CURDATE() AS HomNay
     FROM vw_DonDatPhong v JOIN KHACH_HANG kh ON kh.MaKH = v.MaKH JOIN NHAN_VIEN nv ON nv.MaNV = v.MaNV WHERE v.MaDP = ?`, [maDP]);
  if (!don) throw new LoiApi(404, 'Không tìm thấy đơn đặt phòng.');
  const [phong, khach, dichVu, hoaDon, thanhToan, lichSu, huy, tamTinh] = await Promise.all([
    req.db.chay(`SELECT ct.*, p.SoPhong, p.TrangThaiSuDung, p.TrangThaiVeSinh, lp.TenLoai, lp.SucChua FROM CT_DAT_PHONG ct
      JOIN PHONG p ON p.MaPhong = ct.MaPhong JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai WHERE ct.MaDP = ? ORDER BY p.SoPhong`, [maDP]),
    req.db.chay(`SELECT lt.MaCTDP, kh.MaKH, kh.HoTen, kh.CCCD_HoChieu FROM LUU_TRU_KHACH lt JOIN KHACH_HANG kh ON kh.MaKH = lt.MaKH
      JOIN CT_DAT_PHONG ct ON ct.MaCTDP = lt.MaCTDP WHERE ct.MaDP = ?`, [maDP]),
    req.db.chay(`SELECT sd.*, dv.TenDV, dv.DonViTinh, p.SoPhong, sd.SoLuong * sd.DonGia AS ThanhTien FROM SU_DUNG_DV sd JOIN DICH_VU dv ON dv.MaDV = sd.MaDV
      JOIN CT_DAT_PHONG ct ON ct.MaCTDP = sd.MaCTDP JOIN PHONG p ON p.MaPhong = ct.MaPhong WHERE ct.MaDP = ? ORDER BY sd.ThoiDiem`, [maDP]),
    req.db.mot('SELECT hd.*, nv.HoTen AS NguoiLap FROM HOA_DON hd JOIN NHAN_VIEN nv ON nv.MaNV = hd.MaNV WHERE hd.MaDP = ?', [maDP]),
    req.db.chay('SELECT tt.*, nv.HoTen AS NguoiThu FROM THANH_TOAN tt JOIN NHAN_VIEN nv ON nv.MaNV = tt.MaNV WHERE tt.MaDP = ? ORDER BY tt.ThoiDiem, tt.MaTT', [maDP]),
    req.db.chay('SELECT * FROM vw_LichSuDatPhong WHERE MaDP = ? ORDER BY MaLS', [maDP]),
    req.db.mot('SELECT * FROM HUY_PHONG WHERE MaDP = ?', [maDP]),
    req.db.mot('SELECT fn_TinhTienPhong(?) AS TienPhong, fn_TinhTienDichVu(?) AS TienDichVu, fn_TinhPhuThu(?, NOW()) AS PhuThu', [maDP, maDP, maDP]),
  ]);
  if (don.TrangThai !== 'DANG_LUU_TRU') tamTinh.PhuThu = 0;
  res.json({
    don, hoaDon, thanhToan, lichSu, huy, tamTinh,
    phong: phong.map((p) => ({ ...p, khach: khach.filter((k) => k.MaCTDP === p.MaCTDP), dichVu: dichVu.filter((d) => d.MaCTDP === p.MaCTDP) })),
  });
});

r.post('/', leTan, async (req, res) => {
  const d = z.object({
    MaKH: ma('Khách hàng'), NgayNhan: ngay('ngày nhận'), NgayTra: ngay('ngày trả'),
    Phong: z.array(z.object({ MaPhong: ma('Phòng'), SoKhach: so('Số khách').min(1, 'Mỗi phòng cần ít nhất 1 khách.').max(10, 'Số khách quá lớn.') }), { error: 'Hãy chọn phòng.' })
      .min(1, 'Hãy chọn ít nhất một phòng.').max(20, 'Mỗi đơn tối đa 20 phòng.'),
  }).parse(req.body);
  res.status(201).json((await req.db.goi('sp_DatPhong', d.MaKH, req.nguoiDung.MaNV, d.NgayNhan, d.NgayTra, JSON.stringify(d.Phong)))[0]);
});

r.post('/qua-han', leTan, async (req, res) => res.json((await req.db.goi('sp_XuLyDonQuaHan', req.nguoiDung.MaNV))[0]));
r.post('/:id/xac-nhan', leTan, async (req, res) => { await req.db.goi('sp_XacNhanDatPhong', id(req), req.nguoiDung.MaNV); res.json({ ok: true }); });
r.post('/:id/doi-ngay', leTan, async (req, res) => {
  const d = z.object({ NgayNhan: ngay('ngày nhận'), NgayTra: ngay('ngày trả') }).parse(req.body);
  await req.db.goi('sp_DoiNgayDatPhong', id(req), d.NgayNhan, d.NgayTra);
  res.json({ ok: true });
});
r.post('/:id/huy', leTan, async (req, res) => {
  const { LyDo } = z.object({ LyDo: chu('lý do hủy', 255) }).parse(req.body);
  res.json((await req.db.goi('sp_HuyDatPhong', id(req), req.nguoiDung.MaNV, LyDo))[0]);
});
r.post('/:id/check-in', leTan, async (req, res) => { await req.db.goi('sp_CheckIn', id(req), req.nguoiDung.MaNV); res.json({ ok: true }); });
r.post('/:id/check-out', leTan, async (req, res) => { await req.db.goi('sp_CheckOut', id(req), req.nguoiDung.MaNV); res.json({ ok: true }); });
r.post('/:id/hoa-don', async (req, res) => {
  const { GiamGia } = z.object({ GiamGia: tien('Giảm giá').default(0) }).parse(req.body ?? {});
  res.json((await req.db.goi('sp_LapHoaDon', id(req), req.nguoiDung.MaNV, GiamGia))[0]);
});
r.post('/:id/thanh-toan', async (req, res) => {
  const t = z.object({
    LoaiGiaoDich: luaChon('Loại giao dịch', ['COC', 'THANH_TOAN', 'HOAN']), SoTien: tien('Số tiền').min(1, 'Số tiền phải lớn hơn 0.'),
    PhuongThuc: luaChon('Phương thức', ['TIEN_MAT', 'CHUYEN_KHOAN', 'THE']),
  }).parse(req.body);
  res.json((await req.db.goi('sp_ThanhToan', id(req), req.nguoiDung.MaNV, t.LoaiGiaoDich, t.SoTien, t.PhuongThuc))[0]);
});
r.post('/chi-tiet/:id/khach', leTan, async (req, res) => {
  const { MaKH } = z.object({ MaKH: ma('Khách hàng') }).parse(req.body);
  await req.db.goi('sp_ThemKhachLuuTru', id(req), MaKH);
  res.status(201).json({ ok: true });
});
r.delete('/chi-tiet/:id/khach/:kh', leTan, async (req, res) => { await req.db.goi('sp_XoaKhachLuuTru', id(req), id(req, 'kh')); res.json({ ok: true }); });
r.post('/chi-tiet/:id/dich-vu', leTan, async (req, res) => {
  const d = z.object({ MaDV: ma('Dịch vụ'), SoLuong: so('Số lượng').min(1, 'Số lượng phải từ 1.').max(1000, 'Số lượng quá lớn.') }).parse(req.body);
  await req.db.goi('sp_ThemDichVu', id(req), d.MaDV, d.SoLuong, req.nguoiDung.MaNV);
  res.status(201).json({ ok: true });
});
export default r;
