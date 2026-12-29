import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api, thamSo } from '../api.js';
import { Bang, DauTrang, O, PhanTrang, TaiDuLieu, The, useLa, useTai, useThaoTac, useTre } from '../chung.jsx';
import { DON, ngay, tien } from '../nhan.js';

export default function DonDatPhong() {
  const [ts, setTs] = useSearchParams();
  const loc = { q: ts.get('q') ?? '', trangThai: ts.get('trangThai') ?? '', tu: ts.get('tu') ?? '', den: ts.get('den') ?? '', trang: Number(ts.get('trang') ?? 1) };
  const dat = (o) => setTs(thamSo({ ...loc, trang: '', ...o }), { replace: true });
  const [q, setQ] = useState(loc.q);
  const qTre = useTre(q);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (qTre !== loc.q) dat({ q: qTre }); }, [qTre]);
  const kq = useTai(`/dat-phong?${thamSo(loc)}`);
  const di = useNavigate(), leTan = useLa('QUAN_LY', 'LE_TAN');
  const [chay, ban] = useThaoTac();
  return (
    <>
      <DauTrang ten="Đặt phòng">
        <button disabled={ban} onClick={() => chay(() => api.taiVe(`/dat-phong/xuat?${thamSo({ ...loc, trang: '' })}`, 'don-dat-phong.csv'))}>Xuất CSV</button>
        {leTan && <button disabled={ban} title="Đơn đã xác nhận mà đến 12:00 hôm sau ngày nhận khách chưa tới sẽ chuyển sang Khách không đến" onClick={async () => {
          if (await chay(() => api.gui('/dat-phong/qua-han'), (r) => r.SoDonDaXuLy ? `Đã xử lý ${r.SoDonDaXuLy} đơn quá hạn.` : 'Không có đơn quá hạn.')) kq.tai();
        }}>Xử lý đơn quá hạn</button>}
        {leTan && <button className="chinh" onClick={() => di('/dat-phong/moi')}>Tạo đơn đặt phòng</button>}
      </DauTrang>
      <div className="loc">
        <O nhan="Tìm đơn"><input type="search" placeholder="Tên khách, số điện thoại, mã đơn" value={q} onChange={(e) => setQ(e.target.value)} /></O>
        <O nhan="Trạng thái"><select value={loc.trangThai} onChange={(e) => dat({ trangThai: e.target.value })}><option value="">Tất cả</option>{Object.entries(DON).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></O>
        <O nhan="Nhận phòng từ"><input type="date" value={loc.tu} onChange={(e) => dat({ tu: e.target.value })} /></O>
        <O nhan="Đến"><input type="date" value={loc.den} onChange={(e) => dat({ den: e.target.value })} /></O>
      </div>
      <TaiDuLieu kq={kq}>{(d) => (
        <>
          <Bang khoa="MaDP" dong={d.dong} rongChu="Không có đơn nào khớp bộ lọc." cot={[
            { ten: 'Mã', ve: (x) => <Link to={`/dat-phong/${x.MaDP}`}>#{x.MaDP}</Link> },
            { ten: 'Khách', ve: (x) => <Link to={`/dat-phong/${x.MaDP}`}><b>{x.HoTen}</b></Link> },
            { ten: 'Phòng', ve: 'DanhSachPhong' }, { ten: 'Nhận', ve: (x) => ngay(x.NgayNhanDuKien) }, { ten: 'Trả', ve: (x) => ngay(x.NgayTraDuKien) },
            { ten: 'Trạng thái', ve: (x) => <The bang={DON} ma={x.TrangThai} /> },
            { ten: 'Phải trả', so: true, ve: (x) => tien(x.TongPhaiTra) }, { ten: 'Còn lại', so: true, ve: (x) => tien(x.ConPhaiTra) },
          ]} />
          <PhanTrang trang={loc.trang} tong={d.tong} moiTrang={d.moiTrang} doi={(t) => dat({ trang: t })} />
        </>
      )}</TaiDuLieu>
    </>
  );
}
