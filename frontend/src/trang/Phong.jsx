import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Bang, DauTrang, HopBieuMau, HopThoai, O, OTien, TaiDuLieu, The, useLa, useTai, useThaoTac } from '../chung.jsx';
import { SU_DUNG, VE_SINH_PHONG, tien } from '../nhan.js';
import BangPhong from './BangPhong.jsx';

function SuaPhong({ phong, loai, dong, xong }) {
  const [p, setP] = useState(phong ?? { SoPhong: '', Tang: 1, MaLoai: loai[0]?.MaLoai });
  return (
    <HopBieuMau ten={phong ? `Sửa phòng ${phong.SoPhong}` : 'Thêm phòng'} dong={dong} xong={xong} tin="Đã lưu phòng." gui={() => (phong ? api.sua(`/phong/${phong.MaPhong}`, p) : api.gui('/phong', p))}>
      <div className="doi"><O nhan="Số phòng"><input required maxLength={10} value={p.SoPhong} onChange={(e) => setP({ ...p, SoPhong: e.target.value })} /></O>
        <O nhan="Tầng"><input type="number" required min={1} max={50} value={p.Tang} onChange={(e) => setP({ ...p, Tang: e.target.value })} /></O></div>
      <O nhan="Loại phòng"><select value={p.MaLoai} onChange={(e) => setP({ ...p, MaLoai: e.target.value })}>{loai.map((l) => <option key={l.MaLoai} value={l.MaLoai}>{l.TenLoai}</option>)}</select></O>
    </HopBieuMau>
  );
}
function SuaLoai({ loai, dong, xong }) {
  const [l, setL] = useState(loai.MaLoai ? loai : { TenLoai: '', SucChua: 2, SoGiuong: 1, GiaNiemYet: '', MoTa: '' });
  const o = (k) => ({ value: l[k] ?? '', onChange: (e) => setL({ ...l, [k]: e.target.value }) });
  return (
    <HopBieuMau ten={loai.MaLoai ? 'Sửa loại phòng' : 'Thêm loại phòng'} dong={dong} xong={xong} tin="Đã lưu loại phòng." gui={() => (loai.MaLoai ? api.sua(`/phong/loai/${loai.MaLoai}`, l) : api.gui('/phong/loai', l))}>
      <O nhan="Tên loại"><input required maxLength={60} {...o('TenLoai')} /></O>
      <div className="doi"><O nhan="Sức chứa"><input type="number" required min={1} max={10} {...o('SucChua')} /></O><O nhan="Số giường"><input type="number" required min={1} max={6} {...o('SoGiuong')} /></O></div>
      <O nhan="Giá niêm yết một đêm (đ)" goiY={loai.MaLoai ? 'Đơn đã đặt vẫn giữ giá cũ.' : undefined}><OTien required giaTri={l.GiaNiemYet} doi={(v) => setL({ ...l, GiaNiemYet: v })} /></O>
      <O nhan="Mô tả"><input maxLength={255} {...o('MoTa')} /></O>
    </HopBieuMau>
  );
}

export default function Phong() {
  const ph = useTai('/phong'), loai = useTai('/phong/loai');
  const ql = useLa('QUAN_LY'), baoDon = useLa('QUAN_LY', 'LE_TAN', 'BUONG_PHONG');
  const [xem, setXem] = useState(null), [sua, setSua] = useState(null), [suaLoai, setSuaLoai] = useState(null);
  const [chay, ban] = useThaoTac();
  const di = useNavigate();
  const lai = () => { ph.tai(); loai.tai(); };
  return (
    <>
      <DauTrang ten="Phòng">{ql && <><button onClick={() => setSuaLoai({})}>Thêm loại phòng</button><button className="chinh" onClick={() => setSua({})} disabled={!loai.dl}>Thêm phòng</button></>}</DauTrang>
      <TaiDuLieu kq={ph}>{(d) => <BangPhong phong={d} chon={setXem} />}</TaiDuLieu>
      <section><h2>Loại phòng và giá</h2><TaiDuLieu kq={loai}>{(d) => <Bang khoa="MaLoai" dong={d} cot={[
        { ten: 'Loại phòng', ve: (l) => <b>{l.TenLoai}</b> }, { ten: 'Mô tả', ve: 'MoTa' }, { ten: 'Sức chứa', so: true, ve: 'SucChua' }, { ten: 'Giường', so: true, ve: 'SoGiuong' }, { ten: 'Số phòng', so: true, ve: 'SoPhong' },
        { ten: 'Giá một đêm', so: true, ve: (l) => tien(l.GiaNiemYet) }, ...(ql ? [{ ten: '', ve: (l) => <button className="chu" onClick={() => setSuaLoai(l)}>Sửa</button> }] : [])]} />}</TaiDuLieu></section>
      {xem && <HopThoai ten={`Phòng ${xem.SoPhong}`} dong={() => setXem(null)}>
        <div className="than-hop"><p>{xem.TenLoai}, tối đa {xem.SucChua} khách, {xem.SoGiuong} giường</p><p><The bang={SU_DUNG} ma={xem.TrangThaiSuDung} /> <The bang={VE_SINH_PHONG} ma={xem.TrangThaiVeSinh} /></p>{xem.TenKhach && <p>Khách: <b>{xem.TenKhach}</b></p>}</div>
        <div className="chan-hop">
          {baoDon && xem.TrangThaiVeSinh === 'SACH' && <button disabled={ban} onClick={async () => { if (await chay(() => api.gui(`/phong/${xem.MaPhong}/can-don`), 'Đã báo cần dọn.')) { setXem(null); ph.tai(); } }}>Báo cần dọn</button>}
          {ql && <button onClick={() => { setSua(xem); setXem(null); }}>Sửa phòng</button>}
          {xem.MaDP && <button className="chinh" onClick={() => di(`/dat-phong/${xem.MaDP}`)}>Mở đơn #{xem.MaDP}</button>}
        </div></HopThoai>}
      {sua && <SuaPhong phong={sua.MaPhong ? sua : null} loai={loai.dl} dong={() => setSua(null)} xong={lai} />}
      {suaLoai && <SuaLoai loai={suaLoai} dong={() => setSuaLoai(null)} xong={lai} />}
    </>
  );
}
