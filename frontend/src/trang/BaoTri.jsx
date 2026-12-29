import { useState } from 'react';
import { api } from '../api.js';
import { Bang, DauTrang, HopBieuMau, O, OTien, TaiDuLieu, The, useTai } from '../chung.jsx';
import { BAO_TRI, homNay, ngay, tien } from '../nhan.js';

function TaoPhieu({ phong, dong, xong }) {
  const nay = homNay();
  const [b, setB] = useState({ MaPhong: '', TuNgay: nay, DenNgay: nay, NoiDung: '', ChiPhi: 0 });
  const o = (k) => ({ required: true, value: b[k], onChange: (e) => setB({ ...b, [k]: e.target.value }) });
  return (
    <HopBieuMau ten="Tạo phiếu bảo trì" dong={dong} xong={xong} nut="Tạo phiếu" tin="Đã tạo phiếu bảo trì." gui={() => api.gui('/buong-phong/bao-tri', { ...b, ChiPhi: b.ChiPhi || 0 })}>
      <O nhan="Phòng"><select {...o('MaPhong')}><option value="">Chọn phòng</option>{phong.map((p) => <option key={p.MaPhong} value={p.MaPhong}>{p.SoPhong}, {p.TenLoai}</option>)}</select></O>
      <div className="doi"><O nhan="Từ ngày"><input type="date" min={nay} {...o('TuNgay')} /></O><O nhan="Đến hết ngày"><input type="date" min={b.TuNgay} {...o('DenNgay')} /></O></div>
      <O nhan="Nội dung"><input maxLength={255} {...o('NoiDung')} /></O>
      <O nhan="Chi phí dự kiến (đ)"><OTien giaTri={b.ChiPhi} doi={(v) => setB({ ...b, ChiPhi: v })} /></O>
    </HopBieuMau>
  );
}
export default function BaoTri() {
  const kq = useTai('/buong-phong/bao-tri'), ph = useTai('/phong');
  const [tao, setTao] = useState(false), [dongPhieu, setDongPhieu] = useState(null), [huy, setHuy] = useState(null), [chiPhi, setChiPhi] = useState(0);
  return (
    <>
      <DauTrang ten="Bảo trì" mo="Phòng bị khóa trong thời gian bảo trì và không xuất hiện khi tìm phòng trống."><button className="chinh" disabled={!ph.dl} onClick={() => setTao(true)}>Tạo phiếu bảo trì</button></DauTrang>
      <TaiDuLieu kq={kq}>{(d) => <Bang khoa="MaBT" dong={d} cot={[
        { ten: 'Phòng', ve: (b) => <b>{b.SoPhong}</b> }, { ten: 'Nội dung', ve: 'NoiDung' }, { ten: 'Từ', ve: (b) => ngay(b.TuNgay) }, { ten: 'Đến hết', ve: (b) => ngay(b.DenNgay) }, { ten: 'Phụ trách', ve: 'NguoiPhuTrach' },
        { ten: 'Chi phí', so: true, ve: (b) => tien(b.ChiPhi) }, { ten: 'Trạng thái', ve: (b) => <><The bang={BAO_TRI} ma={b.TrangThai} />{b.QuaHan ? <span className="the do">Quá hạn</span> : null}</> },
        { ten: '', ve: (b) => <span className="nut-nhom">{b.TrangThai === 'DANG_XU_LY' && <button onClick={() => { setChiPhi(b.ChiPhi); setDongPhieu(b); }}>Hoàn tất</button>}{b.TrangThai === 'CHO_XU_LY' && <button onClick={() => setHuy(b)}>Hủy phiếu</button>}</span> }]} />}</TaiDuLieu>
      {tao && <TaoPhieu phong={ph.dl} dong={() => setTao(false)} xong={() => { kq.tai(); ph.tai(); }} />}
      {dongPhieu && <HopBieuMau ten={`Hoàn tất bảo trì phòng ${dongPhieu.SoPhong}`} nut="Hoàn tất" dong={() => setDongPhieu(null)} xong={kq.tai} tin="Đã hoàn tất. Phòng chuyển sang Cần dọn." gui={() => api.gui(`/buong-phong/bao-tri/${dongPhieu.MaBT}/hoan-tat`, { ChiPhi: chiPhi })}>
        <O nhan="Chi phí thực tế (đ)"><OTien required giaTri={chiPhi} doi={setChiPhi} /></O></HopBieuMau>}
      {huy && <HopBieuMau ten="Hủy phiếu bảo trì" nut="Hủy phiếu" nguyHiem dong={() => setHuy(null)} xong={kq.tai} tin="Đã hủy phiếu." gui={() => api.gui(`/buong-phong/bao-tri/${huy.MaBT}/huy`)}><p>Phòng {huy.SoPhong} sẽ mở lại cho khách đặt từ {ngay(huy.TuNgay)}.</p></HopBieuMau>}
    </>
  );
}
