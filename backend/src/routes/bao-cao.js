import { Router } from 'express';
import { chi } from '../xac-thuc.js';
import { LoiApi } from '../loi.js';
import { guiCsv } from '../csv.js';
import { ngay, z } from '../kiem-tra.js';

const r = Router();
const THU_TUC = {
  'doanh-thu': 'sp_BaoCaoDoanhThu', 'loai-phong': 'sp_BaoCaoLoaiPhong', 'dich-vu': 'sp_BaoCaoDichVu',
  'cong-suat': 'sp_BaoCaoCongSuat', 'ty-le-huy': 'sp_BaoCaoTyLeHuy',
};

r.get('/tong-quan', chi('QUAN_LY', 'LE_TAN', 'KE_TOAN'), async (req, res) => {
  const [den, di, dem] = await Promise.all([
    req.db.chay(`SELECT v.*, EXISTS (SELECT 1 FROM CT_DAT_PHONG ct JOIN PHONG p ON p.MaPhong = ct.MaPhong
        WHERE ct.MaDP = v.MaDP AND (p.TrangThaiVeSinh <> 'SACH' OR p.TrangThaiSuDung <> 'TRONG')) AS PhongChuaSanSang
      FROM vw_DonDatPhong v WHERE v.TrangThai IN ('CHO_XAC_NHAN','DA_XAC_NHAN') AND v.NgayNhanDuKien <= CURDATE() ORDER BY v.NgayNhanDuKien, v.MaDP`),
    req.db.chay("SELECT * FROM vw_DonDatPhong WHERE TrangThai = 'DANG_LUU_TRU' AND NgayTraDuKien <= CURDATE() ORDER BY NgayTraDuKien, MaDP"),
    req.db.mot("SELECT COUNT(*) AS ChoXacNhan, CURDATE() AS HomNay FROM DAT_PHONG WHERE TrangThai = 'CHO_XAC_NHAN'"),
  ]);
  res.json({ den, di, ...dem });
});

r.get('/:ten', chi('QUAN_LY', 'KE_TOAN'), async (req, res) => {
  if (!Object.hasOwn(THU_TUC, req.params.ten)) throw new LoiApi(404, 'Không có báo cáo này.');
  const q = z.object({ tu: ngay('từ ngày'), den: ngay('đến ngày'), dang: z.enum(['json', 'csv']).default('json') })
    .refine((v) => v.den >= v.tu, 'Đến ngày không được trước từ ngày.').parse(req.query);
  const dong = await req.db.goi(THU_TUC[req.params.ten], q.tu, q.den);
  if (q.dang === 'csv') return guiCsv(res, `${req.params.ten}-${q.tu}-${q.den}.csv`, dong);
  res.json(dong);
});
export default r;
