import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Bang, DauTrang, HopBieuMau, O, OTien, TaiDuLieu, The, TimKhach, useLa, useTai, useThaoTac } from '../chung.jsx';
import { DON, GIAO_DICH, HOA_DON, PHUONG_THUC, congNgay, ngay, ngayGio, tien } from '../nhan.js';

const BUOC = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_LUU_TRU', 'DA_TRA_PHONG'];

function ThuTien({ ma, loai, goiY, dong, xong }) {
  const [t, setT] = useState({ SoTien: goiY, PhuongThuc: loai === 'HOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT' });
  const ten = { COC: 'Thu tiền cọc', THANH_TOAN: 'Thu tiền', HOAN: 'Hoàn tiền cho khách' }[loai];
  return (
    <HopBieuMau ten={ten} dong={dong} xong={xong} nut={ten} tin="Đã ghi nhận giao dịch." gui={() => api.gui(`/dat-phong/${ma}/thanh-toan`, { ...t, LoaiGiaoDich: loai })}>
      <O nhan="Số tiền (đ)"><OTien required giaTri={t.SoTien} doi={(v) => setT({ ...t, SoTien: v })} /></O>
      <O nhan="Phương thức"><select value={t.PhuongThuc} onChange={(e) => setT({ ...t, PhuongThuc: e.target.value })}>{Object.entries(PHUONG_THUC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></O>
    </HopBieuMau>
  );
}
function DoiNgay({ don, dong, xong }) {
  const dangO = don.TrangThai === 'DANG_LUU_TRU';
  const [n, setN] = useState({ NgayNhan: don.NgayNhanDuKien, NgayTra: don.NgayTraDuKien });
  return (
    <HopBieuMau ten={dangO ? 'Đổi ngày trả' : 'Đổi ngày ở'} dong={dong} xong={xong} nut="Đổi ngày" tin="Đã đổi ngày." gui={() => api.gui(`/dat-phong/${don.MaDP}/doi-ngay`, n)}>
      <div className="doi">
        <O nhan="Ngày nhận"><input type="date" required disabled={dangO} min={don.HomNay} value={n.NgayNhan} onChange={(e) => setN({ ...n, NgayNhan: e.target.value })} /></O>
        <O nhan="Ngày trả"><input type="date" required min={n.NgayNhan && congNgay(n.NgayNhan, 1)} value={n.NgayTra} onChange={(e) => setN({ ...n, NgayTra: e.target.value })} /></O>
      </div>
    </HopBieuMau>
  );
}
function HuyDon({ don, dong, xong }) {
  const [lyDo, setLyDo] = useState('');
  const hoan = don.DaThu - don.PhiHuyHienTai;
  return (
    <HopBieuMau ten={`Hủy đơn #${don.MaDP}`} dong={dong} xong={xong} nguyHiem nut="Hủy đơn" tin="Đã hủy đơn." gui={() => api.gui(`/dat-phong/${don.MaDP}/huy`, { LyDo: lyDo })}>
      <p>{don.PhiHuyHienTai > 0 ? <>Còn dưới 48 giờ trước giờ nhận phòng nên thu phí 1 đêm: <b>{tien(don.PhiHuyHienTai)}</b>.</> : don.TrangThai === 'CHO_XAC_NHAN' ? 'Đơn chưa xác nhận nên hủy không mất phí.' : 'Hủy trước 48 giờ nên không mất phí.'}
        {hoan > 0 && <> Khách được hoàn <b>{tien(hoan)}</b>.</>}{hoan < 0 && <> Khách còn phải trả <b>{tien(-hoan)}</b>.</>}</p>
      <O nhan="Lý do hủy"><input required maxLength={255} value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></O>
    </HopBieuMau>
  );
}
function ThemDichVu({ phong, dong, xong }) {
  const dv = useTai('/dich-vu');
  const [d, setD] = useState({ MaDV: '', SoLuong: 1 });
  const ban = dv.dl?.filter((x) => x.TrangThai === 'DANG_BAN') ?? [];
  const c = ban.find((x) => x.MaDV === Number(d.MaDV));
  return (
    <HopBieuMau ten={`Thêm dịch vụ cho phòng ${phong.SoPhong}`} dong={dong} xong={xong} nut="Thêm" tin="Đã thêm dịch vụ." gui={() => api.gui(`/dat-phong/chi-tiet/${phong.MaCTDP}/dich-vu`, d)}>
      <O nhan="Dịch vụ"><select required value={d.MaDV} onChange={(e) => setD({ ...d, MaDV: e.target.value })}><option value="">Chọn dịch vụ</option>{ban.map((x) => <option key={x.MaDV} value={x.MaDV}>{x.TenDV} ({tien(x.DonGia)}/{x.DonViTinh})</option>)}</select></O>
      <O nhan="Số lượng"><input type="number" required min={1} max={1000} value={d.SoLuong} onChange={(e) => setD({ ...d, SoLuong: e.target.value })} /></O>
      {c && <p>Thành tiền: <b>{tien(c.DonGia * d.SoLuong)}</b></p>}
    </HopBieuMau>
  );
}
function LapHoaDon({ don, tam, giam, dong, xong }) {
  const [g, setG] = useState(giam ?? 0);
  const tong = tam.TienPhong + tam.TienDichVu + tam.PhuThu - (g || 0);
  return (
    <HopBieuMau ten="Lập hóa đơn" dong={dong} xong={xong} nut="Lập hóa đơn" tin="Đã lập hóa đơn." gui={() => api.gui(`/dat-phong/${don.MaDP}/hoa-don`, { GiamGia: g || 0 })}>
      <dl><dt>Tiền phòng ({don.SoDem} đêm)</dt><dd>{tien(tam.TienPhong)}</dd><dt>Dịch vụ</dt><dd>{tien(tam.TienDichVu)}</dd><dt>Phụ thu trả muộn</dt><dd>{tien(tam.PhuThu)}</dd></dl>
      <O nhan="Giảm giá (đ)"><OTien giaTri={g} doi={setG} /></O>
      <dl className="tong"><dt>Tổng cộng</dt><dd>{tien(tong)}</dd></dl>
    </HopBieuMau>
  );
}
function ThemKhachO({ phong, dong, xong }) {
  const [k, setK] = useState(null);
  return (
    <HopBieuMau ten={`Khai báo khách phòng ${phong.SoPhong}`} dong={dong} xong={xong} nut="Thêm khách" tin="Đã khai báo khách." gui={async () => { if (!k) throw new Error('Hãy chọn khách.'); await api.gui(`/dat-phong/chi-tiet/${phong.MaCTDP}/khach`, { MaKH: k.MaKH }); }}>
      {k ? <p><b>{k.HoTen}</b>, {k.CCCD_HoChieu} <button type="button" className="chu" onClick={() => setK(null)}>Chọn lại</button></p> : <TimKhach chon={setK} />}
    </HopBieuMau>
  );
}

export default function ChiTietDon() {
  const { id } = useParams();
  const kq = useTai(`/dat-phong/${id}`);
  const leTan = useLa('QUAN_LY', 'LE_TAN');
  const [chay, ban] = useThaoTac();
  const [hop, setHop] = useState(null); // [tên, dữ liệu]
  const dong = () => setHop(null);
  const lam = async (duong, tin) => { await chay(() => api.gui(`/dat-phong/${id}/${duong}`), tin); kq.tai(); };
  return <TaiDuLieu kq={kq}>{({ don, phong, hoaDon, thanhToan, lichSu, huy, tamTinh }) => {
    const tt = don.TrangThai, mo = (t, d) => () => setHop([t, d]);
    const ketThucSom = tt === 'DA_HUY' || tt === 'KHONG_DEN';
    const tongMoi = tamTinh.TienPhong + tamTinh.TienDichVu + tamTinh.PhuThu - (hoaDon?.GiamGia ?? 0);
    const cu = tt === 'DANG_LUU_TRU' && hoaDon && hoaDon.TongTien !== tongMoi;
    const con = don.ConPhaiTra, thieuCoc = don.CocToiThieu - don.DaThu;
    const chua = phong.filter((p) => p.TrangThaiVeSinh !== 'SACH' || p.TrangThaiSuDung !== 'TRONG').map((p) => p.SoPhong);
    const chuaDen = don.HomNay < don.NgayNhanDuKien;
    // Bước tiếp theo của đơn: câu hướng dẫn và nút chính.
    let huong = null, nut = null;
    if (tt === 'CHO_XAC_NHAN') {
      if (thieuCoc > 0) { huong = `Thu cọc tối thiểu ${tien(thieuCoc)} để xác nhận đơn.`; nut = <button className="chinh" onClick={mo('tien', ['COC', thieuCoc])}>Thu tiền cọc</button>; }
      else { huong = 'Đã đủ tiền cọc, có thể xác nhận đơn.'; nut = leTan && <button className="chinh" disabled={ban} onClick={() => lam('xac-nhan', 'Đã xác nhận đơn.')}>Xác nhận đơn</button>; }
    } else if (tt === 'DA_XAC_NHAN') {
      huong = chuaDen ? `Khách nhận phòng ngày ${ngay(don.NgayNhanDuKien)}.` : chua.length ? `Phòng ${chua.join(', ')} chưa sẵn sàng, chưa nhận phòng được.` : 'Phòng đã sẵn sàng, có thể nhận phòng.';
      nut = leTan && !chuaDen && <button className="chinh" disabled={ban || chua.length > 0} onClick={() => lam('check-in', 'Đã nhận phòng.')}>Nhận phòng</button>;
    } else if (tt === 'DANG_LUU_TRU') {
      if (!hoaDon) { huong = 'Lập hóa đơn khi khách chuẩn bị trả phòng.'; nut = <button className="chinh" onClick={mo('hoadon')}>Lập hóa đơn</button>; }
      else if (cu) { huong = 'Chi phí đã thay đổi sau khi lập hóa đơn, cần lập lại.'; nut = <button className="chinh" onClick={mo('hoadon')}>Lập lại hóa đơn</button>; }
      else if (con > 0) { huong = `Khách còn phải trả ${tien(con)}.`; nut = <button className="chinh" onClick={mo('tien', ['THANH_TOAN', con])}>Thu tiền</button>; }
      else if (con < 0) { huong = `Khách đã trả thừa ${tien(-con)}.`; nut = <button className="chinh" onClick={mo('tien', ['HOAN', -con])}>Hoàn tiền</button>; }
      else { huong = 'Hóa đơn đã thanh toán đủ, có thể trả phòng.'; nut = leTan && <button className="chinh" disabled={ban} onClick={() => lam('check-out', 'Đã trả phòng. Phòng chuyển sang Cần dọn.')}>Trả phòng</button>; }
    } else if (ketThucSom && con > 0) { huong = `Khách còn nợ phí hủy ${tien(con)}.`; nut = <button className="chinh" onClick={mo('tien', ['THANH_TOAN', con])}>Thu phí hủy</button>; }
    const moDon = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_LUU_TRU'].includes(tt);
    return (
      <>
        <DauTrang ten={`Đơn #${don.MaDP}: ${don.HoTen}`} mo={`${don.SDT} · ${don.CCCD_HoChieu} · ${don.QuocTich} · lập bởi ${don.NguoiLap} lúc ${ngayGio(don.NgayDat)}`}>
          {hoaDon && <Link className="nut" to={`/dat-phong/${id}/hoa-don`}>Xem hóa đơn</Link>}
          {leTan && moDon && <button onClick={mo('ngay')}>{tt === 'DANG_LUU_TRU' ? 'Đổi ngày trả' : 'Đổi ngày'}</button>}
          {leTan && (tt === 'CHO_XAC_NHAN' || tt === 'DA_XAC_NHAN') && <button className="nguy-nhe" onClick={mo('huy')}>Hủy đơn</button>}
        </DauTrang>
        {ketThucSom ? <p className="nhac do"><The bang={DON} ma={tt} /> {huy && <>{huy.LyDo}, lúc {ngayGio(huy.ThoiDiemHuy)}. Phí: <b>{tien(huy.PhiHuy)}</b></>}</p>
          : <ol className="tien-trinh">{BUOC.map((b, i) => <li key={b} className={BUOC.indexOf(tt) > i ? 'qua' : tt === b ? 'nay' : ''} aria-current={tt === b ? 'step' : undefined}>{DON[b][0]}</li>)}</ol>}
        {huong && <div className="buoc-tiep"><p>{huong}</p>{nut}</div>}
        <div className="chi-tiet">
          <div>
            {phong.map((p) => (
              <section key={p.MaCTDP} className="phong-don">
                <h2>Phòng {p.SoPhong} <small>{p.TenLoai}, {tien(p.DonGia)}/đêm</small></h2>
                <p className="mo">{p.ThoiDiemCheckIn ? `Nhận ${ngayGio(p.ThoiDiemCheckIn)}` : 'Chưa nhận phòng'}{p.ThoiDiemCheckOut && `, trả ${ngayGio(p.ThoiDiemCheckOut)}`}</p>
                <h3>Khách ở ({p.khach.length}/{p.SoKhach}) {leTan && moDon && p.khach.length < p.SoKhach && <button className="chu" onClick={mo('khach', p)}>Khai báo khách</button>}</h3>
                {p.khach.length > 0 && <ul className="ds-khach">{p.khach.map((k) => <li key={k.MaKH}>{k.HoTen} <span>{k.CCCD_HoChieu}</span>
                  {leTan && moDon && <button className="chu" disabled={ban} aria-label={`Bỏ ${k.HoTen}`} onClick={async () => { if (await chay(() => api.xoa(`/dat-phong/chi-tiet/${p.MaCTDP}/khach/${k.MaKH}`), 'Đã bỏ khách khỏi phòng.')) kq.tai(); }}>Bỏ</button>}</li>)}</ul>}
                <h3>Dịch vụ {leTan && tt === 'DANG_LUU_TRU' && <button className="chu" onClick={mo('dichvu', p)}>Thêm dịch vụ</button>}</h3>
                {p.dichVu.length > 0 ? <Bang khoa="MaSD" dong={p.dichVu} cot={[{ ten: 'Dịch vụ', ve: 'TenDV' }, { ten: 'Lúc', ve: (d) => ngayGio(d.ThoiDiem) }, { ten: 'SL', so: true, ve: 'SoLuong' }, { ten: 'Đơn giá', so: true, ve: (d) => tien(d.DonGia) }, { ten: 'Thành tiền', so: true, ve: (d) => tien(d.ThanhTien) }]} /> : <p className="mo">Chưa dùng dịch vụ nào.</p>}
              </section>
            ))}
            <section><h2>Lịch sử đơn</h2><ol className="lich-su">{lichSu.map((l) => <li key={l.MaLS}><time>{ngayGio(l.ThoiDiem)}</time><span><b>{DON[l.TrangThaiMoi][0]}</b><br />{l.NguoiThucHien}</span></li>)}</ol></section>
          </div>
          <aside className="tom-tat">
            <h2>Chi phí</h2>
            <dl><dt>Thời gian ở</dt><dd>{ngay(don.NgayNhanDuKien)} đến {ngay(don.NgayTraDuKien)}, {don.SoDem} đêm</dd></dl>
            {!ketThucSom && <dl>
              <dt>Tiền phòng</dt><dd>{tien(hoaDon?.TienPhong ?? tamTinh.TienPhong)}</dd><dt>Dịch vụ</dt><dd>{tien(hoaDon?.TienDichVu ?? tamTinh.TienDichVu)}</dd>
              <dt>Phụ thu</dt><dd>{tien(hoaDon?.PhuThu ?? tamTinh.PhuThu)}</dd>{hoaDon?.GiamGia > 0 && <><dt>Giảm giá</dt><dd>-{tien(hoaDon.GiamGia)}</dd></>}</dl>}
            <dl className="tong"><dt>{ketThucSom ? 'Phí hủy' : hoaDon ? 'Tổng hóa đơn' : 'Tạm tính'}</dt><dd>{tien(don.TongPhaiTra)}</dd><dt>Đã thu</dt><dd>{tien(don.DaThu)}</dd><dt>{con < 0 ? 'Cần hoàn lại' : 'Còn phải trả'}</dt><dd>{tien(Math.abs(con))}</dd></dl>
            {hoaDon && <p><The bang={HOA_DON} ma={hoaDon.TrangThai} /></p>}
            {tt === 'DA_XAC_NHAN' && con > 0 && <button className="chu" onClick={mo('tien', ['COC', con])}>Thu thêm cọc</button>}
            {thanhToan.length > 0 && <><h3>Giao dịch</h3><ul className="giao-dich">{thanhToan.map((t) => <li key={t.MaTT}><span><b>{GIAO_DICH[t.LoaiGiaoDich]}</b><small>{ngayGio(t.ThoiDiem)}, {PHUONG_THUC[t.PhuongThuc]}, {t.NguoiThu}</small></span><span>{t.LoaiGiaoDich === 'HOAN' ? '-' : ''}{tien(t.SoTien)}</span></li>)}</ul></>}
          </aside>
        </div>
        {hop?.[0] === 'tien' && <ThuTien ma={id} loai={hop[1][0]} goiY={hop[1][1]} dong={dong} xong={kq.tai} />}
        {hop?.[0] === 'ngay' && <DoiNgay don={don} dong={dong} xong={kq.tai} />}
        {hop?.[0] === 'huy' && <HuyDon don={don} dong={dong} xong={kq.tai} />}
        {hop?.[0] === 'hoadon' && <LapHoaDon don={don} tam={tamTinh} giam={hoaDon?.GiamGia} dong={dong} xong={kq.tai} />}
        {hop?.[0] === 'dichvu' && <ThemDichVu phong={hop[1]} dong={dong} xong={kq.tai} />}
        {hop?.[0] === 'khach' && <ThemKhachO phong={hop[1]} dong={dong} xong={kq.tai} />}
      </>
    );
  }}</TaiDuLieu>;
}
