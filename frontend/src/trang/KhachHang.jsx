import { useRef, useState } from 'react';
import { api } from '../api.js';
import { Bang, DauTrang, HopBieuMau, HopThoai, O, PhanTrang, TaiDuLieu, useLa, useTai, useThaoTac, useTre } from '../chung.jsx';
import { homNay, ngay } from '../nhan.js';

export function BieuMauKhach({ khach, dong, xong }) {
  const [k, setK] = useState(khach ?? { HoTen: '', CCCD_HoChieu: '', SDT: '', Email: '', QuocTich: 'Việt Nam', NgaySinh: '' });
  const o = (t) => ({ value: k[t] ?? '', onChange: (e) => setK({ ...k, [t]: e.target.value }) });
  const kq = useRef(k);
  return (
    <HopBieuMau ten={khach ? 'Sửa khách hàng' : 'Thêm khách hàng'} dong={dong} tin="Đã lưu khách hàng." xong={() => xong?.(kq.current)}
      gui={async () => { if (khach) { await api.sua(`/khach-hang/${khach.MaKH}`, k); kq.current = k; } else kq.current = { ...k, ...(await api.gui('/khach-hang', k)) }; }}>
      <O nhan="Họ tên"><input required maxLength={100} {...o('HoTen')} /></O>
      <div className="doi"><O nhan="CCCD hoặc hộ chiếu"><input required maxLength={20} {...o('CCCD_HoChieu')} /></O><O nhan="Số điện thoại"><input required inputMode="tel" {...o('SDT')} /></O></div>
      <O nhan="Email"><input type="email" {...o('Email')} /></O>
      <div className="doi"><O nhan="Quốc tịch"><input maxLength={50} {...o('QuocTich')} /></O><O nhan="Ngày sinh"><input type="date" max={homNay()} {...o('NgaySinh')} /></O></div>
    </HopBieuMau>
  );
}

export default function KhachHang() {
  const [q, setQ] = useState('');
  const [trang, setTrang] = useState(1);
  const tim = useTre(q);
  const kq = useTai(`/khach-hang?q=${encodeURIComponent(tim)}&trang=${trang}`);
  const [sua, setSua] = useState(null);
  const [kqNhap, setKqNhap] = useState(null);
  const [chay, ban] = useThaoTac();
  const tep = useRef(null), duocSua = useLa('QUAN_LY', 'LE_TAN');
  const nhap = async (e) => {
    const f = new FormData(); f.append('tep', e.target.files[0]); e.target.value = '';
    if (await chay(async () => setKqNhap(await api.gui('/khach-hang/nhap', f)))) kq.tai();
  };
  return (
    <>
      <DauTrang ten="Khách hàng">
        <button disabled={ban} onClick={() => chay(() => api.taiVe('/khach-hang/xuat', 'khach-hang.csv'))}>Xuất CSV</button>
        {duocSua && <><input ref={tep} hidden type="file" accept=".csv,text/csv" onChange={nhap} /><button disabled={ban} onClick={() => tep.current.click()}>Nhập CSV</button>
          <button className="chinh" onClick={() => setSua({})}>Thêm khách hàng</button></>}
      </DauTrang>
      <div className="loc"><O nhan="Tìm khách"><input type="search" placeholder="Tên, CCCD/hộ chiếu, số điện thoại" value={q} onChange={(e) => { setQ(e.target.value); setTrang(1); }} /></O></div>
      <TaiDuLieu kq={kq}>{(d) => <>
        <Bang khoa="MaKH" dong={d.dong} rongChu="Không tìm thấy khách nào." cot={[
          { ten: 'Họ tên', ve: (k) => <b>{k.HoTen}</b> }, { ten: 'CCCD/Hộ chiếu', ve: 'CCCD_HoChieu' }, { ten: 'Điện thoại', ve: 'SDT' }, { ten: 'Email', ve: 'Email' },
          { ten: 'Quốc tịch', ve: 'QuocTich' }, { ten: 'Ngày sinh', ve: (k) => ngay(k.NgaySinh) }, { ten: 'Số đơn', so: true, ve: 'SoDon' },
          ...(duocSua ? [{ ten: '', ve: (k) => <button className="chu" onClick={() => setSua(k)}>Sửa</button> }] : []),
        ]} />
        <PhanTrang trang={trang} tong={d.tong} moiTrang={d.moiTrang} doi={setTrang} /></>}</TaiDuLieu>
      {sua && <BieuMauKhach khach={sua.MaKH ? sua : null} dong={() => setSua(null)} xong={kq.tai} />}
      {kqNhap && <HopThoai ten="Kết quả nhập tệp" dong={() => setKqNhap(null)}><div className="than-hop">
        <p>Đã thêm {kqNhap.thanhCong} khách.{kqNhap.loi.length > 0 && ` ${kqNhap.loi.length} dòng bị bỏ qua:`}</p>
        {kqNhap.loi.length > 0 && <Bang dong={kqNhap.loi} cot={[{ ten: 'Dòng trong tệp', ve: 'dong' }, { ten: 'Lý do', ve: 'lyDo' }]} />}</div></HopThoai>}
    </>
  );
}
