import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/700.css';
import './kieu.css';
import { api, layToken, luuToken } from './api.js';
import { HopBieuMau, KhungThongBao, NguoiDungCtx, O } from './chung.jsx';
import { VAI_TRO } from './nhan.js';
import DangNhap from './trang/DangNhap.jsx';
import TongQuan from './trang/TongQuan.jsx';
import DonDatPhong from './trang/DonDatPhong.jsx';
import DatPhongMoi from './trang/DatPhongMoi.jsx';
import ChiTietDon from './trang/ChiTietDon.jsx';
import InHoaDon from './trang/InHoaDon.jsx';
import KhachHang from './trang/KhachHang.jsx';
import Phong from './trang/Phong.jsx';
import DichVu from './trang/DichVu.jsx';
import HoaDon from './trang/HoaDon.jsx';
import VeSinh from './trang/VeSinh.jsx';
import BaoTri from './trang/BaoTri.jsx';
import NhanVien from './trang/NhanVien.jsx';
import SaoLuu from './trang/SaoLuu.jsx';
const BaoCao = lazy(() => import('./trang/BaoCao.jsx'));

const QL = 'QUAN_LY', LT = 'LE_TAN', BP = 'BUONG_PHONG', KT = 'KE_TOAN';
const MENU = [
  ['/', 'Tổng quan', TongQuan, [QL, LT, KT]],
  ['/dat-phong', 'Đặt phòng', DonDatPhong, [QL, LT, KT]],
  ['/khach-hang', 'Khách hàng', KhachHang, [QL, LT, KT]],
  ['/phong', 'Phòng', Phong, [QL, LT, BP, KT]],
  ['/dich-vu', 'Dịch vụ', DichVu, [QL, LT, KT]],
  ['/hoa-don', 'Hóa đơn', HoaDon, [QL, LT, KT]],
  ['/ve-sinh', 'Vệ sinh', VeSinh, [QL, BP]],
  ['/bao-tri', 'Bảo trì', BaoTri, [QL, BP]],
  ['/bao-cao', 'Báo cáo', BaoCao, [QL, KT]],
  ['/nhan-vien', 'Nhân viên', NhanVien, [QL]],
  ['/sao-luu', 'Sao lưu', SaoLuu, [QL]],
];

function DoiMatKhau({ dong }) {
  const [m, setM] = useState({ MatKhauCu: '', MatKhauMoi: '' });
  const o = (k) => ({ type: 'password', required: true, value: m[k], onChange: (e) => setM({ ...m, [k]: e.target.value }) });
  return (
    <HopBieuMau ten="Đổi mật khẩu" dong={dong} tin="Đã đổi mật khẩu." nut="Đổi mật khẩu" gui={async () => luuToken((await api.gui('/xac-thuc/doi-mat-khau', m)).token)}>
      <O nhan="Mật khẩu hiện tại"><input {...o('MatKhauCu')} autoComplete="current-password" /></O>
      <O nhan="Mật khẩu mới" goiY="Ít nhất 8 ký tự, có cả chữ và số."><input {...o('MatKhauMoi')} autoComplete="new-password" /></O>
    </HopBieuMau>
  );
}

function UngDung() {
  const [nguoiDung, setNguoiDung] = useState(undefined);
  const [tin, setTin] = useState('');
  const [doiMk, setDoiMk] = useState(false);
  useEffect(() => {
    if (!layToken()) setNguoiDung(null);
    else api.lay('/xac-thuc/toi').then(setNguoiDung, () => setNguoiDung(null));
    const het = (e) => { setTin(e.detail ?? ''); setNguoiDung(null); };
    window.addEventListener('het-phien', het);
    return () => window.removeEventListener('het-phien', het);
  }, []);
  const ra = useCallback(() => { luuToken(null); setTin(''); setNguoiDung(null); }, []);
  const ctx = useMemo(() => ({ nguoiDung, ra }), [nguoiDung, ra]);
  if (nguoiDung === undefined) return <div className="trong-rong">Đang tải…</div>;
  if (!nguoiDung) return <DangNhap tin={tin} vao={(d) => { luuToken(d.token); setNguoiDung(d.nguoiDung); }} />;
  const menu = MENU.filter(([, , , vt]) => vt.includes(nguoiDung.VaiTro));
  const xemDon = [QL, LT, KT].includes(nguoiDung.VaiTro);
  return (
    <NguoiDungCtx.Provider value={ctx}>
      <div className="khung">
        <aside>
          <div className="hieu"><img src="/icon.svg" alt="" /><span>Quản lý khách sạn</span></div>
          <nav aria-label="Chức năng">{menu.map(([d, t]) => <NavLink key={d} to={d} end={d === '/'}>{t}</NavLink>)}</nav>
          <div className="toi"><b>{nguoiDung.HoTen}</b><span>{VAI_TRO[nguoiDung.VaiTro]}</span>
            <div><button className="chu" onClick={() => setDoiMk(true)}>Đổi mật khẩu</button><button className="chu" onClick={ra}>Đăng xuất</button></div></div>
        </aside>
        <main>
          <Suspense fallback={<div className="trong-rong">Đang tải…</div>}>
            <Routes>
              {menu.map(([d, , Trang]) => <Route key={d} path={d} element={<Trang />} />)}
              {[QL, LT].includes(nguoiDung.VaiTro) && <Route path="/dat-phong/moi" element={<DatPhongMoi />} />}
              {xemDon && <Route path="/dat-phong/:id" element={<ChiTietDon />} />}
              {xemDon && <Route path="/dat-phong/:id/hoa-don" element={<InHoaDon />} />}
              <Route path="*" element={<Navigate to={menu.at(nguoiDung.VaiTro === BP ? 1 : 0)[0]} replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      {doiMk && <DoiMatKhau dong={() => setDoiMk(false)} />}
    </NguoiDungCtx.Provider>
  );
}

createRoot(document.getElementById('root')).render(<BrowserRouter><KhungThongBao><UngDung /></KhungThongBao></BrowserRouter>);
