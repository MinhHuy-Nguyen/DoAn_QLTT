import { Router } from 'express';
import { chi } from '../xac-thuc.js';
import { LoiApi } from '../loi.js';
import { chu, id, ma, ngay, rong, so, tien, z } from '../kiem-tra.js';

const r = Router();
const ql = chi('QUAN_LY');

r.get('/', async (req, res) => {
  // Buồng phòng không được xem tên khách nên không dùng view tình trạng phòng.
  const sql = req.nguoiDung.VaiTro === 'BUONG_PHONG'
    ? 'SELECT p.*, lp.TenLoai, lp.SucChua, lp.SoGiuong FROM PHONG p JOIN LOAI_PHONG lp ON lp.MaLoai = p.MaLoai ORDER BY p.SoPhong'
    : 'SELECT * FROM vw_TinhTrangPhong ORDER BY SoPhong';
  res.json(await req.db.chay(sql));
});

r.get('/trong', chi('QUAN_LY', 'LE_TAN'), async (req, res) => {
  const q = z.object({ nhan: ngay('ngày nhận'), tra: ngay('ngày trả'), loai: rong(ma('Loại phòng')) }).parse(req.query);
  res.json(await req.db.goi('sp_DanhSachPhongTrong', q.nhan, q.tra, q.loai));
});

const mauPhong = z.object({ SoPhong: chu('số phòng', 10), Tang: so('Tầng').min(1, 'Tầng phải từ 1.').max(50, 'Tầng tối đa 50.'), MaLoai: ma('Loại phòng') });
r.post('/', ql, async (req, res) => {
  const p = mauPhong.parse(req.body);
  res.status(201).json((await req.db.goi('sp_ThemPhong', p.SoPhong, p.Tang, p.MaLoai))[0]);
});
r.put('/:id', ql, async (req, res) => {
  const kq = await req.db.chay('UPDATE PHONG SET ? WHERE MaPhong = ?', [mauPhong.parse(req.body), id(req)]);
  if (!kq.affectedRows) throw new LoiApi(404, 'Không tìm thấy phòng.');
  res.json({ ok: true });
});
r.post('/:id/can-don', chi('QUAN_LY', 'LE_TAN', 'BUONG_PHONG'), async (req, res) => {
  await req.db.goi('sp_BaoCanDon', id(req));
  res.json({ ok: true });
});

r.get('/loai', async (req, res) => {
  res.json(await req.db.chay('SELECT lp.*, (SELECT COUNT(*) FROM PHONG p WHERE p.MaLoai = lp.MaLoai) AS SoPhong FROM LOAI_PHONG lp ORDER BY lp.GiaNiemYet'));
});
const mauLoai = z.object({
  TenLoai: chu('tên loại phòng', 60), SucChua: so('Sức chứa').min(1, 'Sức chứa từ 1 đến 10.').max(10, 'Sức chứa từ 1 đến 10.'),
  SoGiuong: so('Số giường').min(1, 'Số giường từ 1 đến 6.').max(6, 'Số giường từ 1 đến 6.'),
  GiaNiemYet: tien('Giá').min(1, 'Giá phải lớn hơn 0.'), MoTa: rong(z.string().trim().max(255, 'Mô tả quá dài.')),
});
r.post('/loai', ql, async (req, res) => {
  const kq = await req.db.chay('INSERT INTO LOAI_PHONG SET ?', [mauLoai.parse(req.body)]);
  res.status(201).json({ MaLoai: kq.insertId });
});
r.put('/loai/:id', ql, async (req, res) => {
  const { GiaNiemYet, ...conLai } = mauLoai.parse(req.body);
  // Sửa thông tin trước: trùng tên thì dừng ở đây, giá chưa bị đổi.
  const kq = await req.db.chay('UPDATE LOAI_PHONG SET ? WHERE MaLoai = ?', [conLai, id(req)]);
  if (!kq.affectedRows) throw new LoiApi(404, 'Không tìm thấy loại phòng.');
  await req.db.goi('sp_CapNhatGiaPhong', id(req), GiaNiemYet);
  res.json({ ok: true });
});
export default r;
