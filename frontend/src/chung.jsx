import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { api } from './api.js';
import { so } from './nhan.js';

export const NguoiDungCtx = createContext(null);
export const useNguoiDung = () => useContext(NguoiDungCtx);
export const useLa = (...vt) => vt.includes(useNguoiDung().nguoiDung.VaiTro);

/* ---------- Thông báo ---------- */
const TinCtx = createContext(() => {});
export function KhungThongBao({ children }) {
  const [ds, setDs] = useState([]);
  const bao = useCallback((chu, loi = false) => {
    const id = Math.random();
    setDs((d) => [...d.slice(-2), { id, chu, loi }]);
    setTimeout(() => setDs((d) => d.filter((x) => x.id !== id)), loi ? 7000 : 3500);
  }, []);
  return (
    <TinCtx.Provider value={bao}>
      {children}
      <div className="thong-bao" role="status" aria-live="polite">
        {ds.map((t) => <div key={t.id} className={t.loi ? 'tin loi' : 'tin'}>{t.chu}</div>)}
      </div>
    </TinCtx.Provider>
  );
}
export const useBao = () => useContext(TinCtx);

/** Tải dữ liệu; bỏ qua kết quả cũ nếu đường dẫn đã đổi. */
export function useTai(duong) {
  const [s, setS] = useState({ dl: null, loi: null, dangTai: true });
  const lan = useRef(0);
  const tai = useCallback(async () => {
    if (!duong) return;
    const nay = ++lan.current;
    setS((x) => ({ ...x, dangTai: true, loi: null }));
    try {
      const dl = await api.lay(duong);
      if (nay === lan.current) setS({ dl, loi: null, dangTai: false });
    } catch (e) {
      if (nay === lan.current) setS((x) => ({ ...x, loi: e.message, dangTai: false }));
    }
  }, [duong]);
  useEffect(() => { tai(); return () => { lan.current++; }; }, [tai]);
  return { ...s, tai };
}

/** Chạy một thao tác ghi: chặn bấm hai lần, báo kết quả. Trả về true nếu thành công. */
export function useThaoTac() {
  const bao = useBao();
  const [ban, setBan] = useState(false);
  const chay = useCallback(async (viec, thanhCong) => {
    setBan(true);
    try {
      const kq = await viec();
      if (thanhCong) bao(typeof thanhCong === 'function' ? thanhCong(kq) : thanhCong);
      return true;
    } catch (e) { bao(e.message, true); return false; } finally { setBan(false); }
  }, [bao]);
  return [chay, ban];
}

export function useTre(v, ms = 300) {
  const [t, setT] = useState(v);
  useEffect(() => { const h = setTimeout(() => setT(v), ms); return () => clearTimeout(h); }, [v, ms]);
  return t;
}

/* ---------- Thành phần ---------- */
export const The = ({ bang, ma }) => { const [chu, tong] = bang[ma] ?? [ma, 'xam']; return <span className={`the ${tong}`}>{chu}</span>; };

export function TaiDuLieu({ kq, children }) {
  // Báo lỗi trước, để không hiện số liệu cũ như thể là kết quả mới.
  if (kq.loi) return <div className="trong-rong"><p>{kq.loi}</p><button onClick={kq.tai}>Thử lại</button></div>;
  if (kq.dl) return children(kq.dl);
  return <div className="trong-rong">Đang tải…</div>;
}

export const DauTrang = ({ ten, mo, children }) => (
  <header className="dau-trang"><div><h1>{ten}</h1>{mo && <p>{mo}</p>}</div><div className="nut-nhom">{children}</div></header>
);

export function O({ nhan, goiY, children }) {
  return <label className="o"><span>{nhan}</span>{children}{goiY && <small>{goiY}</small>}</label>;
}

export function OTien({ giaTri, doi, ...con }) {
  return <input inputMode="numeric" value={giaTri === '' || giaTri == null ? '' : so(giaTri)} {...con}
    onChange={(e) => { const s = e.target.value.replace(/\D/g, '').slice(0, 12); doi(s === '' ? '' : Number(s)); }} />;
}

export function HopThoai({ ten, dong, rong, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className={rong ? 'rong' : ''} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); dong(); }}>
      <div className="dau-hop"><h2 id={id}>{ten}</h2><button type="button" className="nhe" onClick={dong} aria-label="Đóng">✕</button></div>
      {children}
    </dialog>
  );
}

/** Hộp thoại có biểu mẫu. gui() trả về promise; thành công thì đóng. */
export function HopBieuMau({ ten, dong, gui, nut = 'Lưu', tin, nguyHiem, rong, xong, children }) {
  const [chay, ban] = useThaoTac();
  return (
    <HopThoai ten={ten} dong={dong} rong={rong}>
      <form onSubmit={async (e) => { e.preventDefault(); if (await chay(gui, tin)) { dong(); xong?.(); } }}>
        <div className="than-hop">{children}</div>
        <div className="chan-hop"><button type="button" onClick={dong}>Đóng</button><button className={nguyHiem ? 'nguy' : 'chinh'} disabled={ban}>{ban ? 'Đang xử lý…' : nut}</button></div>
      </form>
    </HopThoai>
  );
}

/** cot: [{ten, so?, ve}] */
export function Bang({ cot, dong, khoa, rongChu = 'Chưa có dữ liệu.', chan }) {
  if (!dong.length) return <div className="trong-rong">{rongChu}</div>;
  return (
    <div className="cuon"><table>
      <thead><tr>{cot.map((c, i) => <th key={i} className={c.so ? 'so' : ''}>{c.ten}</th>)}</tr></thead>
      <tbody>{dong.map((d, i) => <tr key={khoa ? d[khoa] : i}>{cot.map((c, j) => <td key={j} className={c.so ? 'so' : ''}>{typeof c.ve === 'string' ? d[c.ve] : c.ve(d)}</td>)}</tr>)}</tbody>
      {chan && <tfoot><tr>{chan.map((c, i) => <td key={i} className={cot[i].so ? 'so' : ''}>{c}</td>)}</tr></tfoot>}
    </table></div>
  );
}

export function PhanTrang({ trang, tong, moiTrang, doi }) {
  const so_ = Math.max(1, Math.ceil(tong / moiTrang));
  if (so_ === 1) return null;
  return (
    <nav className="phan-trang" aria-label="Phân trang">
      <button disabled={trang <= 1} onClick={() => doi(trang - 1)}>Trước</button>
      <span>Trang {trang} / {so_} ({so(tong)} dòng)</span>
      <button disabled={trang >= so_} onClick={() => doi(trang + 1)}>Sau</button>
    </nav>
  );
}

export function TimKhach({ chon }) {
  const [q, setQ] = useState('');
  const tim = useTre(q.trim());
  const kq = useTai(tim ? `/khach-hang?q=${encodeURIComponent(tim)}` : null);
  return (
    <div className="tim-khach">
      <input type="search" placeholder="Tìm theo tên, CCCD hoặc số điện thoại" aria-label="Tìm khách hàng" value={q} onChange={(e) => setQ(e.target.value)} />
      {tim && kq.dl && <ul>{kq.dl.dong.slice(0, 6).map((k) => (
        <li key={k.MaKH}><button type="button" onClick={() => { chon(k); setQ(''); }}><b>{k.HoTen}</b> <span>{k.CCCD_HoChieu} · {k.SDT}</span></button></li>
      ))}{!kq.dl.dong.length && <li className="khong">Không tìm thấy khách phù hợp.</li>}</ul>}
    </div>
  );
}
