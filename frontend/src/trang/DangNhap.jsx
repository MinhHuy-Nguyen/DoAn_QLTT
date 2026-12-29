import { useState } from 'react';
import { api } from '../api.js';
import { O } from '../chung.jsx';

export default function DangNhap({ vao, tin }) {
  const [m, setM] = useState({ TenDangNhap: '', MatKhau: '' });
  const [loi, setLoi] = useState(tin);
  const [ban, setBan] = useState(false);
  const gui = async (e) => {
    e.preventDefault(); setBan(true); setLoi('');
    try { vao(await api.gui('/xac-thuc/dang-nhap', m)); } catch (x) { setLoi(x.message); setBan(false); }
  };
  return (
    <div className="dang-nhap">
      <form onSubmit={gui}>
        <img src="/icon.svg" alt="" />
        <h1>Quản lý khách sạn</h1>
        <p>Đăng nhập bằng tài khoản nhân viên của bạn.</p>
        <O nhan="Tên đăng nhập"><input autoFocus required autoComplete="username" value={m.TenDangNhap} onChange={(e) => setM({ ...m, TenDangNhap: e.target.value })} /></O>
        <O nhan="Mật khẩu"><input type="password" required autoComplete="current-password" value={m.MatKhau} onChange={(e) => setM({ ...m, MatKhau: e.target.value })} /></O>
        {loi && <p className="bao-loi" role="alert">{loi}</p>}
        <button className="chinh" disabled={ban}>{ban ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
    </div>
  );
}
