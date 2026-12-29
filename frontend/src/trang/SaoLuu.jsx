import { useState } from 'react';
import { api } from '../api.js';
import { Bang, DauTrang, HopBieuMau, TaiDuLieu, useTai, useThaoTac } from '../chung.jsx';
import { so } from '../nhan.js';

export default function SaoLuu() {
  const kq = useTai('/sao-luu');
  const [chay, ban] = useThaoTac();
  const [chon, setChon] = useState(null);
  const luc = (t) => new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  return (
    <>
      <DauTrang ten="Sao lưu và phục hồi" mo="Mỗi bản gồm toàn bộ bảng, dữ liệu, thủ tục, trigger và sự kiện.">
        <button className="chinh" disabled={ban} onClick={async () => { if (await chay(() => api.gui('/sao-luu'), 'Đã tạo bản sao lưu.')) kq.tai(); }}>{ban ? 'Đang xử lý…' : 'Sao lưu ngay'}</button></DauTrang>
      <TaiDuLieu kq={kq}>{(d) => <Bang khoa="Ten" dong={d} rongChu="Chưa có bản sao lưu nào." cot={[
        { ten: 'Tệp', ve: 'Ten' }, { ten: 'Thời điểm', ve: (x) => luc(x.ThoiDiem) }, { ten: 'Dung lượng', so: true, ve: (x) => `${so(Math.ceil(x.KichThuoc / 1024))} KB` },
        { ten: '', ve: (x) => <span className="nut-nhom"><button disabled={ban} onClick={() => chay(() => api.taiVe(`/sao-luu/${x.Ten}`, x.Ten))}>Tải về</button><button disabled={ban} className="nguy-nhe" onClick={() => setChon(x)}>Phục hồi</button></span> }]} />}</TaiDuLieu>
      {chon && <HopBieuMau ten="Phục hồi dữ liệu" nguyHiem nut="Phục hồi" dong={() => setChon(null)} xong={kq.tai} tin="Đã phục hồi dữ liệu." gui={() => api.gui(`/sao-luu/${chon.Ten}/phuc-hoi`)}>
        <p>Dữ liệu hiện tại sẽ được thay bằng bản lúc <b>{luc(chon.ThoiDiem)}</b>. Mọi thay đổi sau thời điểm đó sẽ mất.</p><p>Hệ thống tự sao lưu dữ liệu hiện tại trước khi phục hồi, nên bạn có thể quay lại.</p></HopBieuMau>}
    </>
  );
}
