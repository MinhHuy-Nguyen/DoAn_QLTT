import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bang, DauTrang, O, PhanTrang, TaiDuLieu, The, useTai } from '../chung.jsx';
import { HOA_DON, ngayGio, tien } from '../nhan.js';

export default function HoaDon() {
  const [tt, setTt] = useState(''), [trang, setTrang] = useState(1);
  const kq = useTai(`/dat-phong/hoa-don?trangThai=${tt}&trang=${trang}`);
  return (
    <>
      <DauTrang ten="Hóa đơn" />
      <div className="loc"><O nhan="Trạng thái"><select value={tt} onChange={(e) => { setTt(e.target.value); setTrang(1); }}><option value="">Tất cả</option>{Object.entries(HOA_DON).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></O></div>
      <TaiDuLieu kq={kq}>{(d) => <><Bang khoa="MaHD" dong={d.dong} rongChu="Không có hóa đơn nào." cot={[
        { ten: 'Số', ve: (h) => <Link to={`/dat-phong/${h.MaDP}/hoa-don`}>HD{String(h.MaHD).padStart(5, '0')}</Link> }, { ten: 'Khách', ve: (h) => <Link to={`/dat-phong/${h.MaDP}`}><b>{h.HoTen}</b></Link> }, { ten: 'Ngày lập', ve: (h) => ngayGio(h.NgayLap) },
        { ten: 'Phòng', so: true, ve: (h) => tien(h.TienPhong) }, { ten: 'Dịch vụ', so: true, ve: (h) => tien(h.TienDichVu) }, { ten: 'Phụ thu', so: true, ve: (h) => tien(h.PhuThu) }, { ten: 'Giảm', so: true, ve: (h) => tien(h.GiamGia) },
        { ten: 'Tổng', so: true, ve: (h) => <b>{tien(h.TongTien)}</b> }, { ten: 'Trạng thái', ve: (h) => <The bang={HOA_DON} ma={h.TrangThai} /> }]} />
        <PhanTrang trang={trang} tong={d.tong} moiTrang={d.moiTrang} doi={setTrang} /></>}</TaiDuLieu>
    </>
  );
}
