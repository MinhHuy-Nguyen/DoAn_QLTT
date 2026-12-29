import { useState } from 'react';
import { api } from '../api.js';
import { Bang, DauTrang, TaiDuLieu, The, useTai, useThaoTac } from '../chung.jsx';
import { KET_QUA_DON, ngayGio } from '../nhan.js';

export default function VeSinh() {
  const kq = useTai('/buong-phong/ve-sinh');
  const [chay, ban] = useThaoTac();
  const [nguoi, setNguoi] = useState({});
  const lam = async (viec, tin) => { await chay(viec, tin); kq.tai(); };
  const ketQua = (v, KetQua, tin) => lam(() => api.gui(`/buong-phong/ve-sinh/${v.MaVS}/ket-qua`, { KetQua }), tin);
  return (
    <>
      <DauTrang ten="Vệ sinh phòng">
        <button className="chinh" disabled={ban} onClick={() => lam(() => api.gui('/buong-phong/ve-sinh/tu-dong'), (r) => r.SoPhongDaPhanCong ? `Đã phân công ${r.SoPhongDaPhanCong} phòng.` : 'Mọi phòng cần dọn đều đã có người phụ trách.')}>Tự động phân công</button>
      </DauTrang>
      <TaiDuLieu kq={kq}>{({ canDon, ganDay, nhanVien }) => <>
        <Bang khoa="MaPhong" dong={canDon} rongChu="Tất cả phòng đều sạch." cot={[
          { ten: 'Phòng', ve: (v) => <><b>{v.SoPhong}</b>{v.CoKhachDenHomNay ? <span className="the vang">Có khách đến hôm nay</span> : null}</> }, { ten: 'Loại', ve: 'TenLoai' },
          { ten: 'Trạng thái', ve: (v) => (v.KetQua ? <The bang={KET_QUA_DON} ma={v.KetQua} /> : <span className="the xam">Chưa phân công</span>) },
          { ten: 'Người dọn', ve: (v) => v.KetQua === 'DANG_DON' ? v.NguoiDon : (
            <select aria-label={`Người dọn phòng ${v.SoPhong}`} disabled={ban} value={nguoi[v.MaPhong] ?? v.MaNV ?? ''} onChange={(e) => { const MaNV = Number(e.target.value); setNguoi({ ...nguoi, [v.MaPhong]: MaNV }); lam(() => api.gui('/buong-phong/ve-sinh', { MaPhong: v.MaPhong, MaNV }), 'Đã phân công.').then(() => setNguoi({})); }}>
              <option value="" disabled>Chọn nhân viên</option>{nhanVien.map((n) => <option key={n.MaNV} value={n.MaNV}>{n.HoTen}</option>)}</select>) },
          { ten: 'Bắt đầu', ve: (v) => ngayGio(v.BatDau) },
          { ten: '', ve: (v) => v.KetQua === 'CHO_DON' ? <button disabled={ban} onClick={() => ketQua(v, 'DANG_DON', 'Đã bắt đầu dọn.')}>Bắt đầu dọn</button>
            : v.KetQua === 'DANG_DON' ? <span className="nut-nhom"><button className="chinh" disabled={ban} onClick={() => ketQua(v, 'DAT', `Phòng ${v.SoPhong} đã sạch.`)}>Đạt</button><button disabled={ban} onClick={() => ketQua(v, 'KHONG_DAT', `Phòng ${v.SoPhong} cần dọn lại.`)}>Không đạt</button></span> : null },
        ]} />
        <section><h2>Dọn gần đây</h2><Bang khoa="MaVS" dong={ganDay} cot={[{ ten: 'Phòng', ve: 'SoPhong' }, { ten: 'Người dọn', ve: 'NguoiDon' }, { ten: 'Bắt đầu', ve: (v) => ngayGio(v.BatDau) }, { ten: 'Kết thúc', ve: (v) => ngayGio(v.KetThuc) }, { ten: 'Kết quả', ve: (v) => <The bang={KET_QUA_DON} ma={v.KetQua} /> }]} /></section>
      </>}</TaiDuLieu>
    </>
  );
}
