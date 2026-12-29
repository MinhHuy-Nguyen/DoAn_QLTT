import { Router } from 'express';
import { chi } from '../xac-thuc.js';
import { LoiApi } from '../loi.js';
import { chu, id, luaChon, tien, z } from '../kiem-tra.js';

const r = Router();
const mau = z.object({ TenDV: chu('tên dịch vụ', 100), DonViTinh: chu('đơn vị tính', 30), DonGia: tien('Đơn giá'), TrangThai: luaChon('Trạng thái', ['DANG_BAN', 'NGUNG_BAN']).default('DANG_BAN') });
r.get('/', chi('QUAN_LY', 'LE_TAN', 'KE_TOAN'), async (req, res) => res.json(await req.db.chay('SELECT * FROM DICH_VU ORDER BY TrangThai, TenDV')));
r.post('/', chi('QUAN_LY'), async (req, res) => {
  const kq = await req.db.chay('INSERT INTO DICH_VU SET ?', [mau.parse(req.body)]);
  res.status(201).json({ MaDV: kq.insertId });
});
r.put('/:id', chi('QUAN_LY'), async (req, res) => {
  const kq = await req.db.chay('UPDATE DICH_VU SET ? WHERE MaDV = ?', [mau.parse(req.body), id(req)]);
  if (!kq.affectedRows) throw new LoiApi(404, 'Không tìm thấy dịch vụ.');
  res.json({ ok: true });
});
export default r;
