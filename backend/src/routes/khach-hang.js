import { Router } from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { chi } from '../xac-thuc.js';
import { dichLoi, LoiApi } from '../loi.js';
import { guiCsv } from '../csv.js';
import { id, mauKhachHang, so, z } from '../kiem-tra.js';

const r = Router();
const xem = chi('QUAN_LY', 'LE_TAN', 'KE_TOAN');
const sua = chi('QUAN_LY', 'LE_TAN');
const nhanTep = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024, files: 1 } });
const them = (db, k) => db.goi('sp_ThemKhachHang', k.HoTen, k.CCCD_HoChieu, k.SDT, k.Email, k.QuocTich, k.NgaySinh);

r.get('/', xem, async (req, res) => {
  const { q, trang } = z.object({ q: z.string().max(100, 'Từ khóa tối đa 100 ký tự.').default(''), trang: so('Trang').min(1).default(1) }).parse(req.query);
  const dong = await req.db.goi('sp_TimKhachHang', q.trim(), 20, (trang - 1) * 20);
  res.json({ dong, tong: dong[0]?.TongSo ?? 0, moiTrang: 20 });
});

r.get('/xuat', xem, async (req, res) => {
  const dong = await req.db.chay('SELECT HoTen, CCCD_HoChieu, SDT, Email, QuocTich, NgaySinh FROM KHACH_HANG ORDER BY MaKH');
  guiCsv(res, 'khach-hang.csv', dong, ['HoTen', 'CCCD_HoChieu', 'SDT', 'Email', 'QuocTich', 'NgaySinh']);
});

r.post('/nhap', sua, nhanTep.single('tep'), async (req, res) => {
  if (!req.file) throw new LoiApi(400, 'Hãy chọn tệp CSV.');
  let dong;
  try {
    // Excel dùng thiết lập vùng Việt Nam lưu CSV bằng dấu chấm phẩy.
    const tieuDe = req.file.buffer.toString('utf8').split('\n', 1)[0];
    dong = parse(req.file.buffer, { delimiter: tieuDe.includes(';') ? ';' : ',', info: true, bom: true, columns: true, skip_empty_lines: true, trim: true, relax_column_count: true });
  } catch {
    throw new LoiApi(400, 'Không đọc được tệp, hãy kiểm tra định dạng CSV (UTF-8, phân cách bằng dấu phẩy hoặc chấm phẩy).');
  }
  if (!dong.length || !('CCCD_HoChieu' in dong[0].record)) throw new LoiApi(400, 'Tệp cần có dòng tiêu đề: HoTen, CCCD_HoChieu, SDT, Email, QuocTich, NgaySinh.');
  if (dong.length > 1000) throw new LoiApi(400, 'Mỗi lần nhập tối đa 1000 dòng.');
  const loi = [];
  let thanhCong = 0;
  for (const { record: d, info } of dong) {
    try {
      await them(req.db, mauKhachHang.parse(d));
      thanhCong++;
    } catch (e) {
      const dich = dichLoi(e);
      if (!dich) throw e;
      loi.push({ dong: info.lines, lyDo: dich[1] });
    }
  }
  res.json({ thanhCong, loi });
});

r.post('/', sua, async (req, res) => {
  const [kq] = await them(req.db, mauKhachHang.parse(req.body));
  res.status(201).json(kq);
});

r.put('/:id', sua, async (req, res) => {
  const k = mauKhachHang.parse(req.body);
  const kq = await req.db.chay('UPDATE KHACH_HANG SET ? WHERE MaKH = ?', [k, id(req)]);
  if (!kq.affectedRows) throw new LoiApi(404, 'Không tìm thấy khách hàng.');
  res.json({ ok: true });
});
export default r;
