import express from 'express';
import helmet from 'helmet';
import { cauHinh } from './cau-hinh.js';
import { csdl } from './csdl.js';
import { LoiApi, xuLyLoi } from './loi.js';
import { batBuocDangNhap } from './xac-thuc.js';
import taiKhoan from './routes/tai-khoan.js';
import khachHang from './routes/khach-hang.js';
import phong from './routes/phong.js';
import datPhong from './routes/dat-phong.js';
import dichVu from './routes/dich-vu.js';
import buongPhong from './routes/buong-phong.js';
import baoCao from './routes/bao-cao.js';
import nhanSu from './routes/nhan-su.js';
import saoLuu, { trangThai } from './routes/sao-luu.js';

const app = express();
app.set('trust proxy', 1); // sau nginx
app.use(helmet());
app.use(express.json({ limit: '200kb' }));

app.get('/api/suc-khoe', async (req, res) => { await csdl('DANG_NHAP').chay('SELECT 1'); res.json({ ok: true }); });
app.use('/api', (req, res, next) => {
  if (trangThai.dangPhucHoi) throw new LoiApi(503, 'Hệ thống đang phục hồi dữ liệu, hãy thử lại sau ít phút.');
  next();
});
app.use('/api/xac-thuc', taiKhoan);
app.use('/api', batBuocDangNhap);
app.use('/api/khach-hang', khachHang);
app.use('/api/phong', phong);
app.use('/api/dat-phong', datPhong);
app.use('/api/dich-vu', dichVu);
app.use('/api/buong-phong', buongPhong);
app.use('/api/bao-cao', baoCao);
app.use('/api/nhan-vien', nhanSu);
app.use('/api/sao-luu', saoLuu);
app.use((req, res) => res.status(404).json({ loi: 'Không tìm thấy đường dẫn.' }));
app.use(xuLyLoi);

app.listen(cauHinh.cong, () => console.log(`Backend chạy ở cổng ${cauHinh.cong}`));
