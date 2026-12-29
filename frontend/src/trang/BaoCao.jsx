import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, thamSo } from '../api.js';
import { Bang, DauTrang, O, TaiDuLieu, useTai, useThaoTac } from '../chung.jsx';
import { congNgay, homNay, ngay, so, tien } from '../nhan.js';

const MAU = '#0e7c7b', LUOI = '#dfe6e5', CHU = '#53686a';
const tr = (v) => (v >= 1e6 ? `${so(Math.round(v / 1e5) / 10)} tr` : so(v));
const tong = (ds, k) => ds.reduce((s, d) => s + d[k], 0);
const thangVN = (t) => `${t.slice(5, 7)}/${t.slice(0, 4)}`;
const tip = (ve) => ({ formatter: (v, n) => [ve(v), n], cursor: { fill: '#0e7c7b14' }, contentStyle: { border: `1px solid ${LUOI}`, borderRadius: 6, fontSize: 13 }, itemStyle: { color: '#17292b' } });
const truc = { tick: { fill: CHU, fontSize: 12 }, tickLine: false, axisLine: { stroke: LUOI } };

const Cot = ({ dl, x, y, ten, ve = tien, nhanY = tr }) => (
  <ResponsiveContainer width="100%" height={280}><BarChart data={dl} margin={{ top: 8, right: 8, left: 8 }}>
    <CartesianGrid vertical={false} stroke={LUOI} /><XAxis dataKey={x} {...truc} minTickGap={16} /><YAxis {...truc} axisLine={false} tickFormatter={nhanY} width={64} allowDecimals={false} />
    <Tooltip {...tip(ve)} /><Bar dataKey={y} name={ten} fill={MAU} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} /></BarChart></ResponsiveContainer>
);
const Ngang = ({ dl, x, y, ten }) => (
  <ResponsiveContainer width="100%" height={Math.max(160, dl.length * 34 + 40)}><BarChart data={dl} layout="vertical" margin={{ right: 24, left: 8 }}>
    <CartesianGrid horizontal={false} stroke={LUOI} /><XAxis type="number" {...truc} tickFormatter={tr} /><YAxis type="category" dataKey={x} {...truc} axisLine={false} width={150} interval={0} />
    <Tooltip {...tip(tien)} /><Bar dataKey={y} name={ten} fill={MAU} radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false} /></BarChart></ResponsiveContainer>
);

function DoanhThu({ dl }) {
  const [theo, setTheo] = useState('ngay');
  const thang = Object.values(dl.reduce((m, d) => {
    const k = d.Ngay.slice(0, 7); m[k] ??= { Ngay: k, SoHoaDon: 0, TienPhong: 0, TienDichVu: 0, PhuThu: 0, GiamGia: 0, DoanhThu: 0 };
    for (const c of ['SoHoaDon', 'TienPhong', 'TienDichVu', 'PhuThu', 'GiamGia', 'DoanhThu']) m[k][c] += d[c];
    return m;
  }, {}));
  const ds = (theo === 'ngay' ? dl : thang).map((d) => ({ ...d, Nhan: theo === 'ngay' ? ngay(d.Ngay).slice(0, 5) : thangVN(d.Ngay) }));
  const cot = ['TienPhong', 'TienDichVu', 'PhuThu', 'GiamGia', 'DoanhThu'];
  return <>
    <div className="so-lon"><span>Doanh thu trong kỳ</span><strong>{tien(tong(dl, 'DoanhThu'))}</strong><span>{so(tong(dl, 'SoHoaDon'))} hóa đơn đã thanh toán</span></div>
    <div className="nut-nhom chon-theo" role="group" aria-label="Gộp theo"><button aria-pressed={theo === 'ngay'} onClick={() => setTheo('ngay')}>Theo ngày</button><button aria-pressed={theo === 'thang'} onClick={() => setTheo('thang')}>Theo tháng</button></div>
    {ds.length > 0 && <Cot dl={ds} x="Nhan" y="DoanhThu" ten="Doanh thu" />}
    <Bang khoa="Ngay" dong={ds} rongChu="Không có hóa đơn đã thanh toán trong kỳ." chan={['Tổng', so(tong(dl, 'SoHoaDon')), ...cot.map((c) => tien(tong(dl, c)))]} cot={[
      { ten: theo === 'ngay' ? 'Ngày' : 'Tháng', ve: (d) => (theo === 'ngay' ? ngay(d.Ngay) : thangVN(d.Ngay)) }, { ten: 'Hóa đơn', so: true, ve: 'SoHoaDon' },
      ...cot.map((c, i) => ({ ten: ['Tiền phòng', 'Dịch vụ', 'Phụ thu', 'Giảm giá', 'Doanh thu'][i], so: true, ve: (d) => tien(d[c]) }))]} />
  </>;
}
const LoaiPhong = ({ dl }) => <><Ngang dl={dl} x="TenLoai" y="TienPhong" ten="Tiền phòng" /><Bang khoa="MaLoai" dong={dl} chan={['Tổng', so(tong(dl, 'SoLuotThue')), so(tong(dl, 'SoDem')), tien(tong(dl, 'TienPhong'))]} cot={[{ ten: 'Loại phòng', ve: 'TenLoai' }, { ten: 'Lượt thuê', so: true, ve: 'SoLuotThue' }, { ten: 'Số đêm', so: true, ve: 'SoDem' }, { ten: 'Tiền phòng', so: true, ve: (d) => tien(d.TienPhong) }]} /></>;
const DichVu = ({ dl }) => <>{dl.length > 0 && <Ngang dl={dl} x="TenDV" y="DoanhThu" ten="Doanh thu" />}<Bang khoa="MaDV" dong={dl} rongChu="Không có dịch vụ nào trong kỳ." chan={['Tổng', so(tong(dl, 'SoLuot')), '', tien(tong(dl, 'DoanhThu'))]} cot={[{ ten: 'Dịch vụ', ve: 'TenDV' }, { ten: 'Lượt dùng', so: true, ve: 'SoLuot' }, { ten: 'Số lượng', so: true, ve: (d) => `${so(d.SoLuong)} ${d.DonViTinh}` }, { ten: 'Doanh thu', so: true, ve: (d) => tien(d.DoanhThu) }]} /></>;
const CongSuat = ({ dl }) => {
  const tb = dl.length ? (100 * tong(dl, 'PhongCoKhach')) / tong(dl, 'TongPhong') : 0;
  return <>
    <div className="so-lon"><span>Công suất trung bình</span><strong>{so(Math.round(tb * 10) / 10)}%</strong><span>{so(tong(dl, 'PhongCoKhach'))} đêm phòng có khách trên {so(tong(dl, 'TongPhong'))}</span></div>
    <ResponsiveContainer width="100%" height={280}><LineChart data={dl.map((d) => ({ ...d, Nhan: ngay(d.Ngay).slice(0, 5) }))} margin={{ top: 8, right: 16, left: 8 }}>
      <CartesianGrid vertical={false} stroke={LUOI} /><XAxis dataKey="Nhan" {...truc} minTickGap={24} /><YAxis {...truc} axisLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} width={48} />
      <Tooltip {...tip((v) => `${so(v)}%`)} cursor={{ stroke: CHU }} /><Line dataKey="CongSuat" name="Công suất" stroke={MAU} strokeWidth={2} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} /></LineChart></ResponsiveContainer>
    <details><summary>Xem bảng số liệu theo ngày</summary><Bang khoa="Ngay" dong={dl} cot={[{ ten: 'Ngày', ve: (d) => ngay(d.Ngay) }, { ten: 'Phòng có khách', so: true, ve: 'PhongCoKhach' }, { ten: 'Tổng phòng', so: true, ve: 'TongPhong' }, { ten: 'Công suất', so: true, ve: (d) => `${so(d.CongSuat)}%` }]} /></details>
  </>;
};
const TyLeHuy = ({ dl }) => <>{dl.length > 0 && <Cot dl={dl.map((d) => ({ ...d, Nhan: thangVN(d.Thang) }))} x="Nhan" y="TyLe" ten="Tỷ lệ hủy và không đến" ve={(v) => `${so(v)}%`} nhanY={(v) => `${v}%`} />}
  <Bang khoa="Thang" dong={dl} rongChu="Không có đơn nào trong kỳ." cot={[{ ten: 'Tháng nhận phòng', ve: (d) => thangVN(d.Thang) }, { ten: 'Tổng đơn', so: true, ve: 'TongDon' }, { ten: 'Đã hủy', so: true, ve: 'SoDonHuy' }, { ten: 'Không đến', so: true, ve: 'SoKhongDen' }, { ten: 'Tỷ lệ', so: true, ve: (d) => `${so(d.TyLe)}%` }, { ten: 'Phí hủy', so: true, ve: (d) => tien(d.TongPhiHuy) }]} /></>;

const LOAI = { 'doanh-thu': ['Doanh thu', DoanhThu], 'loai-phong': ['Theo loại phòng', LoaiPhong], 'dich-vu': ['Theo dịch vụ', DichVu], 'cong-suat': ['Công suất phòng', CongSuat], 'ty-le-huy': ['Tỷ lệ hủy', TyLeHuy] };

function NoiDung({ ten, ky }) {
  const kq = useTai(`/bao-cao/${ten}?${thamSo(ky)}`);
  const Ve = LOAI[ten][1];
  return <TaiDuLieu kq={kq}>{(dl) => <Ve dl={dl} />}</TaiDuLieu>;
}
export default function BaoCao() {
  const nay = homNay();
  const [ky, setKy] = useState({ tu: congNgay(nay, -60), den: nay });
  const [ten, setTen] = useState('doanh-thu');
  const [chay, ban] = useThaoTac();
  const hopLe = ky.tu && ky.den && ky.den >= ky.tu;
  return (
    <>
      <DauTrang ten="Báo cáo"><button disabled={ban || !hopLe} onClick={() => chay(() => api.taiVe(`/bao-cao/${ten}?${thamSo({ ...ky, dang: 'csv' })}`, `${ten}.csv`))}>Xuất CSV</button><button onClick={() => window.print()}>In báo cáo</button></DauTrang>
      <div className="loc"><O nhan="Từ ngày"><input type="date" value={ky.tu} max={ky.den} onChange={(e) => setKy({ ...ky, tu: e.target.value })} /></O><O nhan="Đến ngày"><input type="date" value={ky.den} min={ky.tu} onChange={(e) => setKy({ ...ky, den: e.target.value })} /></O></div>
      <div className="the-muc" role="tablist">{Object.entries(LOAI).map(([k, [t]]) => <button key={k} role="tab" aria-selected={ten === k} onClick={() => setTen(k)}>{t}</button>)}</div>
      {hopLe ? <NoiDung key={ten} ten={ten} ky={ky} /> : <div className="trong-rong">Đến ngày không được trước từ ngày.</div>}
    </>
  );
}
