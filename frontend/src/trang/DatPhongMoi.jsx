import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, thamSo } from '../api.js';
import { DauTrang, O, TaiDuLieu, TimKhach, useTai, useThaoTac } from '../chung.jsx';
import { congNgay, homNay, soDem, tien } from '../nhan.js';
import { BieuMauKhach } from './KhachHang.jsx';

export default function DatPhongMoi() {
  const nay = homNay();
  const [n, setN] = useState({ nhan: nay, tra: congNgay(nay, 1), loai: '' });
  const [chon, setChon] = useState({}); // MaPhong -> {phong, SoKhach}
  const [khach, setKhach] = useState(null);
  const [themKhach, setThemKhach] = useState(false);
  const [chay, ban] = useThaoTac();
  const di = useNavigate();
  const hopLe = n.nhan && n.tra && n.tra > n.nhan;
  const trong = useTai(hopLe ? `/phong/trong?${thamSo(n)}` : null);
  const loai = useTai('/phong/loai');
  const dem = hopLe ? soDem(n.nhan, n.tra) : 0;
  const ds = Object.values(chon);
  const tong = ds.reduce((s, c) => s + c.phong.GiaNiemYet * dem, 0);
  const doiNgay = (o) => {
    const m = { ...n, ...o };
    if (o.nhan && m.tra <= o.nhan) m.tra = congNgay(o.nhan, 1);
    setN(m); setChon({});
  };
  const bat = (p) => setChon((c) => { const m = { ...c }; if (m[p.MaPhong]) delete m[p.MaPhong]; else m[p.MaPhong] = { phong: p, SoKhach: Math.min(p.SucChua, 2) }; return m; });
  const gui = () => {
    let ma;
    chay(async () => { ma = (await api.gui('/dat-phong', { MaKH: khach.MaKH, NgayNhan: n.nhan, NgayTra: n.tra, Phong: ds.map((c) => ({ MaPhong: c.phong.MaPhong, SoKhach: c.SoKhach })) })).MaDP; }, 'Đã tạo đơn đặt phòng.')
      .then((ok) => (ok ? di(`/dat-phong/${ma}`) : trong.tai()));
  };
  return (
    <>
      <DauTrang ten="Tạo đơn đặt phòng" />
      <div className="dat-moi">
        <div>
          <section><h2>Ngày ở</h2><div className="loc">
            <O nhan="Ngày nhận"><input type="date" min={nay} value={n.nhan} onChange={(e) => doiNgay({ nhan: e.target.value })} /></O>
            <O nhan="Ngày trả"><input type="date" min={n.nhan ? congNgay(n.nhan, 1) : nay} value={n.tra} onChange={(e) => doiNgay({ tra: e.target.value })} /></O>
            <O nhan="Loại phòng"><select value={n.loai} onChange={(e) => setN({ ...n, loai: e.target.value })}><option value="">Tất cả</option>{loai.dl?.map((l) => <option key={l.MaLoai} value={l.MaLoai}>{l.TenLoai}</option>)}</select></O>
          </div></section>
          <section><h2>Phòng trống{trong.dl && hopLe ? ` (${trong.dl.length})` : ''}</h2>
            {!hopLe ? <p>Ngày trả phải sau ngày nhận.</p> : <TaiDuLieu kq={trong}>{(p) => p.length ? <div className="chon-phong">{p.map((x) => (
              <label key={x.MaPhong} className={chon[x.MaPhong] ? 'da-chon' : ''}>
                <input type="checkbox" checked={!!chon[x.MaPhong]} onChange={() => bat(x)} />
                <span><b>{x.SoPhong}</b> {x.TenLoai}<small>Tối đa {x.SucChua} khách, {x.SoGiuong} giường{n.nhan !== nay ? '' : x.TrangThaiSuDung === 'DANG_SU_DUNG' ? ', khách cũ chưa trả phòng' : x.TrangThaiVeSinh !== 'SACH' ? ', chưa dọn xong' : ''}</small></span>
                <span className="gia">{tien(x.GiaNiemYet)}</span>
              </label>))}</div> : <div className="trong-rong">Không còn phòng trống trong khoảng ngày này.</div>}</TaiDuLieu>}
          </section>
        </div>
        <aside className="tom-tat">
          <h2>Tóm tắt đơn</h2>
          {khach ? <p className="khach-chon"><b>{khach.HoTen}</b><br />{khach.CCCD_HoChieu} · {khach.SDT}<br /><button className="chu" onClick={() => setKhach(null)}>Chọn khách khác</button></p>
            : <><TimKhach chon={setKhach} /><button className="chu" onClick={() => setThemKhach(true)}>Thêm khách mới</button></>}
          {ds.length === 0 ? <p className="mo">Chưa chọn phòng.</p> : ds.map((c) => (
            <div className="dong-phong" key={c.phong.MaPhong}><span><b>{c.phong.SoPhong}</b> {tien(c.phong.GiaNiemYet)}/đêm</span>
              <label>Số khách <select value={c.SoKhach} onChange={(e) => setChon({ ...chon, [c.phong.MaPhong]: { ...c, SoKhach: Number(e.target.value) } })}>
                {Array.from({ length: c.phong.SucChua }, (_, i) => <option key={i}>{i + 1}</option>)}</select></label></div>))}
          <dl><dt>Số đêm</dt><dd>{dem}</dd><dt>Tiền phòng</dt><dd>{tien(tong)}</dd><dt>Cọc tối thiểu 30%</dt><dd>{tien(Math.round(tong * 0.3))}</dd></dl>
          <button className="chinh day" disabled={ban || !khach || !ds.length || !hopLe} onClick={gui}>{ban ? 'Đang tạo…' : 'Tạo đơn'}</button>
          {(!khach || !ds.length) && <small className="mo">Chọn khách và ít nhất một phòng để tạo đơn.</small>}
        </aside>
      </div>
      {themKhach && <BieuMauKhach dong={() => setThemKhach(false)} xong={setKhach} />}
    </>
  );
}
