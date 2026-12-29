import { useState } from 'react';
import { api } from '../api.js';
import { Bang, DauTrang, HopBieuMau, O, TaiDuLieu, The, useTai } from '../chung.jsx';
import { VAI_TRO } from '../nhan.js';

const NV = { DANG_LAM: ['Đang làm', 'xanh'], NGHI_VIEC: ['Nghỉ việc', 'xam'] }, TK = { HOAT_DONG: ['Hoạt động', 'xanh'], KHOA: ['Đã khóa', 'do'] };
const Chon = ({ ds, ...p }) => <select {...p}>{Object.entries(ds).map(([k, v]) => <option key={k} value={k}>{Array.isArray(v) ? v[0] : v}</option>)}</select>;

function SuaNV({ nv, dong, xong }) {
  const [n, setN] = useState(nv.MaNV ? nv : { HoTen: '', ChucVu: 'LE_TAN', SDT: '', Email: '', TrangThai: 'DANG_LAM' });
  const o = (k) => ({ value: n[k] ?? '', onChange: (e) => setN({ ...n, [k]: e.target.value }) });
  return (
    <HopBieuMau ten={nv.MaNV ? 'Sửa nhân viên' : 'Thêm nhân viên'} dong={dong} xong={xong} tin="Đã lưu nhân viên." gui={() => (nv.MaNV ? api.sua(`/nhan-vien/${nv.MaNV}`, n) : api.gui('/nhan-vien', n))}>
      <O nhan="Họ tên"><input required maxLength={100} {...o('HoTen')} /></O>
      <div className="doi"><O nhan="Chức vụ"><Chon ds={VAI_TRO} {...o('ChucVu')} /></O><O nhan="Số điện thoại"><input required inputMode="tel" {...o('SDT')} /></O></div>
      <O nhan="Email"><input type="email" {...o('Email')} /></O>
      {nv.MaNV && <O nhan="Trạng thái" goiY="Chuyển sang nghỉ việc sẽ khóa tài khoản ngay."><Chon ds={NV} {...o('TrangThai')} /></O>}
    </HopBieuMau>
  );
}
function SuaTK({ nv, dong, xong }) {
  const co = !!nv.TenDangNhap;
  const [t, setT] = useState({ TenDangNhap: nv.TenDangNhap ?? '', MatKhau: '', VaiTro: nv.VaiTro ?? nv.ChucVu, TrangThai: nv.TrangThaiTK ?? 'HOAT_DONG' });
  const o = (k) => ({ value: t[k], onChange: (e) => setT({ ...t, [k]: e.target.value }) });
  return (
    <HopBieuMau ten={`Tài khoản của ${nv.HoTen}`} dong={dong} xong={xong} tin="Đã lưu tài khoản." nut={co ? 'Lưu' : 'Tạo tài khoản'} gui={() => (co ? api.sua : api.gui)(`/nhan-vien/${nv.MaNV}/tai-khoan`, t)}>
      <O nhan="Tên đăng nhập"><input required disabled={co} autoComplete="off" {...o('TenDangNhap')} /></O>
      <O nhan={co ? 'Mật khẩu mới' : 'Mật khẩu'} goiY={co ? 'Để trống nếu không đổi.' : 'Ít nhất 8 ký tự, có cả chữ và số.'}><input type="password" required={!co} autoComplete="new-password" {...o('MatKhau')} /></O>
      <div className="doi"><O nhan="Vai trò"><Chon ds={VAI_TRO} {...o('VaiTro')} /></O>{co && <O nhan="Trạng thái"><Chon ds={TK} {...o('TrangThai')} /></O>}</div>
    </HopBieuMau>
  );
}
export default function NhanVien() {
  const kq = useTai('/nhan-vien');
  const [sua, setSua] = useState(null), [tk, setTk] = useState(null);
  return (
    <>
      <DauTrang ten="Nhân viên và tài khoản"><button className="chinh" onClick={() => setSua({})}>Thêm nhân viên</button></DauTrang>
      <TaiDuLieu kq={kq}>{(d) => <Bang khoa="MaNV" dong={d} cot={[
        { ten: 'Họ tên', ve: (n) => <b>{n.HoTen}</b> }, { ten: 'Chức vụ', ve: (n) => VAI_TRO[n.ChucVu] }, { ten: 'Điện thoại', ve: 'SDT' }, { ten: 'Trạng thái', ve: (n) => <The bang={NV} ma={n.TrangThai} /> },
        { ten: 'Tài khoản', ve: (n) => n.TenDangNhap ?? <span className="mo">Chưa có</span> }, { ten: 'Vai trò', ve: (n) => VAI_TRO[n.VaiTro] }, { ten: 'Tình trạng tài khoản', ve: (n) => n.TrangThaiTK && <The bang={TK} ma={n.TrangThaiTK} /> },
        { ten: '', ve: (n) => <span className="nut-nhom"><button className="chu" onClick={() => setSua(n)}>Sửa</button>{(n.TenDangNhap || n.TrangThai === 'DANG_LAM') && <button className="chu" onClick={() => setTk(n)}>{n.TenDangNhap ? 'Tài khoản' : 'Tạo tài khoản'}</button>}</span> }]} />}</TaiDuLieu>
      {sua && <SuaNV nv={sua} dong={() => setSua(null)} xong={kq.tai} />}{tk && <SuaTK nv={tk} dong={() => setTk(null)} xong={kq.tai} />}
    </>
  );
}
