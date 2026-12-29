import { Link, useNavigate } from 'react-router-dom';
import { Bang, DauTrang, TaiDuLieu, The, useLa, useTai } from '../chung.jsx';
import { DON, ngay, tien } from '../nhan.js';
import BangPhong from './BangPhong.jsx';

export default function TongQuan() {
  const tq = useTai('/bao-cao/tong-quan'), ph = useTai('/phong');
  const di = useNavigate(), leTan = useLa('QUAN_LY', 'LE_TAN');
  const cotKhach = { ten: 'Khách', ve: (d) => <Link to={`/dat-phong/${d.MaDP}`}><b>{d.HoTen}</b></Link> };
  return (
    <>
      <DauTrang ten="Tổng quan" mo={tq.dl && `Hôm nay, ${ngay(tq.dl.HomNay)}`}>
        {leTan && <button className="chinh" onClick={() => di('/dat-phong/moi')}>Tạo đơn đặt phòng</button>}
      </DauTrang>
      <TaiDuLieu kq={ph}>{(phong) => <BangPhong phong={phong} chon={(p) => di(p.MaDP ? `/dat-phong/${p.MaDP}` : '/phong')} />}</TaiDuLieu>
      <TaiDuLieu kq={tq}>{(d) => (
        <>
          {d.ChoXacNhan > 0 && <p className="nhac"><Link to="/dat-phong?trangThai=CHO_XAC_NHAN">{d.ChoXacNhan} đơn đang chờ xác nhận</Link></p>}
          <div className="hai-cot">
            <section><h2>Khách dự kiến đến ({d.den.length})</h2>
              <Bang khoa="MaDP" dong={d.den} rongChu="Hôm nay không còn khách nào dự kiến đến." cot={[
                cotKhach, { ten: 'Phòng', ve: 'DanhSachPhong' },
                { ten: 'Tình trạng', ve: (x) => x.TrangThai === 'CHO_XAC_NHAN' ? <The bang={DON} ma={x.TrangThai} /> : x.PhongChuaSanSang ? <span className="the vang">Phòng chưa sẵn sàng</span> : <span className="the xanh">Có thể nhận phòng</span> },
              ]} /></section>
            <section><h2>Khách cần trả phòng ({d.di.length})</h2>
              <Bang khoa="MaDP" dong={d.di} rongChu="Hôm nay không còn khách nào phải trả phòng." cot={[
                cotKhach, { ten: 'Phòng', ve: 'DanhSachPhong' }, { ten: 'Còn phải trả', so: true, ve: (x) => tien(x.ConPhaiTra) },
              ]} /></section>
          </div>
        </>
      )}</TaiDuLieu>
    </>
  );
}
