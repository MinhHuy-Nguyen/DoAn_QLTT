import { Link, useParams } from 'react-router-dom';
import { TaiDuLieu, useTai } from '../chung.jsx';
import { HOA_DON, ngay, ngayGio, so, tien } from '../nhan.js';

export default function InHoaDon() {
  const { id } = useParams();
  const kq = useTai(`/dat-phong/${id}`);
  return <TaiDuLieu kq={kq}>{({ don, phong, hoaDon: h }) => !h ? <div className="trong-rong"><p>Đơn này chưa có hóa đơn.</p><Link className="nut" to={`/dat-phong/${id}`}>Về đơn #{id}</Link></div> : (
    <>
      <div className="nut-nhom khong-in"><Link className="nut" to={`/dat-phong/${id}`}>Về đơn #{id}</Link><button className="chinh" onClick={() => window.print()}>In hóa đơn</button></div>
      <article className="hoa-don">
        <header><h1>Hóa đơn lưu trú</h1><p>Số HD{String(h.MaHD).padStart(5, '0')}<br />Ngày lập {ngayGio(h.NgayLap)}</p></header>
        <p><b>{don.HoTen}</b><br />{don.CCCD_HoChieu}, {don.SDT}<br />Đơn #{don.MaDP}, từ {ngay(don.NgayNhanDuKien)} đến {ngay(don.NgayTraDuKien)}</p>
        <table><thead><tr><th>Nội dung</th><th className="so">SL</th><th className="so">Đơn giá</th><th className="so">Thành tiền</th></tr></thead>
          <tbody>
            {phong.map((p) => <tr key={p.MaCTDP}><td>Phòng {p.SoPhong}, {p.TenLoai} (đêm)</td><td className="so">{don.SoDem}</td><td className="so">{so(p.DonGia)}</td><td className="so">{so(p.DonGia * don.SoDem)}</td></tr>)}
            {phong.flatMap((p) => p.dichVu.map((d) => <tr key={`d${d.MaSD}`}><td>{d.TenDV}, phòng {p.SoPhong}</td><td className="so">{d.SoLuong}</td><td className="so">{so(d.DonGia)}</td><td className="so">{so(d.ThanhTien)}</td></tr>))}
          </tbody></table>
        <dl><dt>Tiền phòng</dt><dd>{tien(h.TienPhong)}</dd><dt>Tiền dịch vụ</dt><dd>{tien(h.TienDichVu)}</dd><dt>Phụ thu trả muộn</dt><dd>{tien(h.PhuThu)}</dd><dt>Giảm giá</dt><dd>-{tien(h.GiamGia)}</dd>
          <dt className="lon">Tổng cộng</dt><dd className="lon">{tien(h.TongTien)}</dd><dt>Đã thu</dt><dd>{tien(don.DaThu)}</dd><dt>Còn phải trả</dt><dd>{tien(don.ConPhaiTra)}</dd></dl>
        <footer><span>{HOA_DON[h.TrangThai][0]}</span><span>Người lập: {h.NguoiLap}</span></footer>
      </article>
    </>
  )}</TaiDuLieu>;
}
