import { useState } from 'react';
import { api } from '../api.js';
import { Bang, DauTrang, HopBieuMau, O, OTien, TaiDuLieu, The, useLa, useTai } from '../chung.jsx';
import { tien } from '../nhan.js';

const TT = { DANG_BAN: ['Đang bán', 'xanh'], NGUNG_BAN: ['Ngừng bán', 'xam'] };
function Sua({ dv, dong, xong }) {
  const [d, setD] = useState(dv.MaDV ? dv : { TenDV: '', DonViTinh: '', DonGia: '', TrangThai: 'DANG_BAN' });
  const o = (k) => ({ value: d[k], onChange: (e) => setD({ ...d, [k]: e.target.value }) });
  return (
    <HopBieuMau ten={dv.MaDV ? 'Sửa dịch vụ' : 'Thêm dịch vụ'} dong={dong} xong={xong} tin="Đã lưu dịch vụ." gui={() => (dv.MaDV ? api.sua(`/dich-vu/${dv.MaDV}`, d) : api.gui('/dich-vu', d))}>
      <O nhan="Tên dịch vụ"><input required maxLength={100} {...o('TenDV')} /></O>
      <div className="doi"><O nhan="Đơn vị tính"><input required maxLength={30} placeholder="suất, kg, lượt" {...o('DonViTinh')} /></O><O nhan="Đơn giá (đ)"><OTien required giaTri={d.DonGia} doi={(v) => setD({ ...d, DonGia: v })} /></O></div>
      <O nhan="Trạng thái"><select {...o('TrangThai')}>{Object.entries(TT).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></O>
    </HopBieuMau>
  );
}
export default function DichVu() {
  const kq = useTai('/dich-vu'), ql = useLa('QUAN_LY');
  const [sua, setSua] = useState(null);
  return (
    <>
      <DauTrang ten="Dịch vụ" mo="Dịch vụ được ghi cho từng phòng trong trang chi tiết đơn, khi khách đang lưu trú.">{ql && <button className="chinh" onClick={() => setSua({})}>Thêm dịch vụ</button>}</DauTrang>
      <TaiDuLieu kq={kq}>{(d) => <Bang khoa="MaDV" dong={d} cot={[{ ten: 'Dịch vụ', ve: (x) => <b>{x.TenDV}</b> }, { ten: 'Đơn vị', ve: 'DonViTinh' }, { ten: 'Đơn giá', so: true, ve: (x) => tien(x.DonGia) }, { ten: 'Trạng thái', ve: (x) => <The bang={TT} ma={x.TrangThai} /> },
        ...(ql ? [{ ten: '', ve: (x) => <button className="chu" onClick={() => setSua(x)}>Sửa</button> }] : [])]} />}</TaiDuLieu>
      {sua && <Sua dv={sua} dong={() => setSua(null)} xong={kq.tai} />}
    </>
  );
}
