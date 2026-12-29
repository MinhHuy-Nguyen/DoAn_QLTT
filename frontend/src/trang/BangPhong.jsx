import { ngay } from '../nhan.js';

export const trangThaiO = (p) => p.TrangThaiSuDung === 'BAO_TRI' ? ['bao-tri', 'Bảo trì']
  : p.TrangThaiSuDung === 'DANG_SU_DUNG' ? ['co-khach', 'Có khách']
  : p.TrangThaiVeSinh === 'CAN_DON' ? ['can-don', 'Cần dọn']
  : p.TrangThaiVeSinh === 'DANG_DON' ? ['dang-don', 'Đang dọn'] : ['san-sang', 'Sẵn sàng'];

/** Sơ đồ phòng theo tầng, giống bảng treo chìa khóa ở quầy lễ tân. */
export default function BangPhong({ phong, chon }) {
  const tang = [...new Set(phong.map((p) => p.Tang))].sort((a, b) => b - a);
  const dem = {};
  phong.forEach((p) => { const [k] = trangThaiO(p); dem[k] = (dem[k] ?? 0) + 1; });
  return (
    <section className="bang-phong">
      <ul className="chu-giai">{[['san-sang', 'Sẵn sàng'], ['co-khach', 'Có khách'], ['can-don', 'Cần dọn'], ['dang-don', 'Đang dọn'], ['bao-tri', 'Bảo trì']].map(([k, t]) =>
        <li key={k}><i className={`o-phong ${k}`} />{t} <b>{dem[k] ?? 0}</b></li>)}</ul>
      {tang.map((t) => (
        <div className="tang" key={t}><span>Tầng {t}</span><div>{phong.filter((p) => p.Tang === t).map((p) => {
          const [k, chu] = trangThaiO(p);
          return (
            <button key={p.MaPhong} className={`o-phong ${k}`} onClick={() => chon(p)}>
              <strong>{p.SoPhong}</strong><em>{p.TenLoai}</em>
              <span>{p.TenKhach ?? chu}</span>
              <small>{p.NgayTraDuKien ? `Trả ${ngay(p.NgayTraDuKien).slice(0, 5)}` : k === 'co-khach' && p.TrangThaiVeSinh !== 'SACH' ? 'Cần dọn' : '\u00a0'}</small>
            </button>
          );
        })}</div></div>
      ))}
    </section>
  );
}
