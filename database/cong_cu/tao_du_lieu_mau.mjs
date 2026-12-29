// Sinh database/init/02_du_lieu_mau.sql. Chạy: MK_HASH='<băm bcrypt>' node database/cong_cu/tao_du_lieu_mau.mjs
// Ngày được ghi tương đối theo CURDATE() nên lúc nào khởi tạo cũng có khách đến/đi trong ngày.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let hat = 20260730;
const rnd = () => { hat = (hat * 1103515245 + 12345) % 2147483648; return hat / 2147483648; };
const nguyen = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const chon = (m) => m[nguyen(0, m.length - 1)];
const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : v.raw ?? `'${v.replace(/'/g, "''")}'`);
const ngay = (n) => ({ raw: `@d + INTERVAL ${n} DAY` });
const luc = (n, h, m = 0) => ({ raw: `TIMESTAMP(@d + INTERVAL ${n} DAY, '${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00')` });
const ra = [];
const bang = (ten, cot, dong) => {
  ra.push(`-- ${ten}: ${dong.length} dòng`);
  for (let i = 0; i < dong.length; i += 50)
    ra.push(`INSERT INTO ${ten}(${cot}) VALUES\n${dong.slice(i, i + 50).map((d) => `(${d.map(q).join(', ')})`).join(',\n')};`);
  ra.push('');
};

// ---------- Khách hàng (50) ----------
const ho = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const dem = ['Văn', 'Thị', 'Minh', 'Thu', 'Quốc', 'Ngọc', 'Đức', 'Thanh', 'Gia', 'Hải'];
const ten = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Khánh', 'Linh', 'Nam', 'Phương', 'Quân', 'Sơn', 'Trang', 'Tuấn', 'Yến'];
const ngoai = [
  ['James Carter', 'Hoa Kỳ'], ['Emily Watson', 'Anh'], ['Kenji Tanaka', 'Nhật Bản'], ['Kim Min-jun', 'Hàn Quốc'],
  ['Marie Dubois', 'Pháp'], ['Lukas Schneider', 'Đức'], ['Olivia Brown', 'Úc'], ['Somchai Prasert', 'Thái Lan'],
];
const khach = [];
const daCo = new Set();
while (khach.length < 42) {
  const t = `${chon(ho)} ${chon(dem)} ${chon(ten)}`;
  if (daCo.has(t)) continue;
  daCo.add(t);
  const i = khach.length + 1;
  khach.push([t, `0790${String(88000000 + i * 13579).padStart(8, '0')}`, `09${String(10000000 + i * 1234567).slice(0, 8)}`,
    i % 4 === 0 ? null : `khach${String(i).padStart(2, '0')}@example.com`, 'Việt Nam', `${nguyen(1960, 2004)}-${String(nguyen(1, 12)).padStart(2, '0')}-${String(nguyen(1, 28)).padStart(2, '0')}`]);
}
ngoai.forEach(([t, qt], i) => khach.push([t, `P${String(4500000 + i * 77123)}`, `+8490${String(1000000 + i * 54321)}`, `guest${i + 1}@example.com`, qt, `${nguyen(1965, 2000)}-0${nguyen(1, 9)}-1${nguyen(0, 9)}`]));

// ---------- Nhân viên (12), tài khoản (12) ----------
const nv = [
  ['Lê Hoàng Phúc', 'QUAN_LY'], ['Nguyễn Thảo Vy', 'LE_TAN'], ['Trần Quang Huy', 'LE_TAN'], ['Phạm Mai Anh', 'LE_TAN'],
  ['Võ Thành Đạt', 'KE_TOAN'], ['Đinh Ngọc Hân', 'KE_TOAN'], ['Bùi Thị Lan', 'BUONG_PHONG'], ['Đỗ Văn Tám', 'BUONG_PHONG'],
  ['Hồ Thị Nga', 'BUONG_PHONG'], ['Phan Văn Lộc', 'BUONG_PHONG'], ['Trương Mỹ Duyên', 'QUAN_LY'], ['Cao Minh Trí', 'LE_TAN'],
];
const nhanVien = nv.map(([t, c], i) => [t, c, `08${String(30000000 + i * 456789)}`, `nv${String(i + 1).padStart(2, '0')}@khachsan.example`, i === 11 ? 'NGHI_VIEC' : 'DANG_LAM']);
const taiKhoan = ['quanly', 'letan', 'letan2', 'letan3', 'ketoan', 'ketoan2', 'buongphong', 'buongphong2', 'buongphong3', 'buongphong4', 'quanly2', 'letan4']
  .map((u, i) => [u, { raw: '@mk' }, nv[i][1], i + 1, i === 11 ? 'KHOA' : 'HOAT_DONG']);
const LT = [2, 3, 4], KT = [5, 6], BP = [7, 8, 9, 10];

// ---------- Loại phòng (10), phòng (20) ----------
const loai = [
  ['Standard Đơn', 1, 1, 450000, 'Phòng 18 m², một giường đơn'], ['Standard Đôi', 2, 1, 600000, 'Phòng 22 m², một giường đôi'],
  ['Standard Twin', 2, 2, 650000, 'Phòng 24 m², hai giường đơn'], ['Superior Đôi', 2, 1, 800000, 'Phòng 28 m², có ban công'],
  ['Superior Twin', 3, 2, 850000, 'Phòng 28 m², hai giường, thêm được một khách'], ['Deluxe', 3, 1, 1100000, 'Phòng 32 m², bồn tắm'],
  ['Deluxe Hướng Biển', 3, 1, 1400000, 'Phòng 34 m², nhìn ra biển'], ['Gia Đình', 4, 2, 1500000, 'Phòng 42 m², hai giường lớn'],
  ['Suite', 4, 2, 2200000, 'Phòng 55 m², phòng khách riêng'], ['Tổng Thống', 6, 3, 5500000, 'Phòng 120 m², tầng cao nhất'],
];
const phongLoai = [1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9, 10];
const phong = phongLoai.map((l, i) => ({ id: i + 1, so: `${Math.floor(i / 4) + 1}0${(i % 4) + 1}`, tang: Math.floor(i / 4) + 1, loai: l, gia: loai[l - 1][3], suc: loai[l - 1][1], sd: 'TRONG', vs: 'SACH' }));

// ---------- Dịch vụ (14) ----------
const dv = [
  ['Buffet sáng', 'suất', 150000], ['Ăn tối theo thực đơn', 'suất', 320000], ['Nước suối minibar', 'chai', 15000], ['Bia minibar', 'lon', 35000],
  ['Snack minibar', 'gói', 25000], ['Giặt ủi', 'kg', 40000], ['Giặt khô áo vest', 'bộ', 120000], ['Đưa đón sân bay', 'lượt', 350000],
  ['Thuê xe máy', 'ngày', 180000], ['Massage 60 phút', 'suất', 450000], ['Giường phụ', 'đêm', 250000], ['Trang trí sinh nhật', 'gói', 600000],
  ['Tour nội thành', 'khách', 550000], ['Fax quốc tế', 'trang', 20000],
].map((d, i) => [...d, i === 13 ? 'NGUNG_BAN' : 'DANG_BAN']);

// ---------- Bảo trì (12): trước để tránh lịch ----------
const baoTri = [
  [1, 7, -80, -79, 'Thay vòi sen', 450000, 'HOAN_TAT'], [5, 8, -72, -70, 'Sơn lại tường', 2300000, 'HOAN_TAT'],
  [9, 9, -65, -64, 'Sửa điều hòa không lạnh', 1200000, 'HOAN_TAT'], [12, 7, -58, -58, 'Thay khóa cửa từ', 850000, 'HOAN_TAT'],
  [16, 10, -50, -48, 'Chống thấm nhà tắm', 4200000, 'HOAN_TAT'], [3, 8, -41, -41, 'Thay bóng đèn', 120000, 'HOAN_TAT'],
  [18, 9, -33, -32, 'Sửa tủ lạnh minibar', 700000, 'HOAN_TAT'], [20, 7, -25, -23, 'Bảo dưỡng định kỳ', 5600000, 'HOAN_TAT'],
  [7, 10, -14, -14, 'Sửa bồn cầu', 380000, 'HOAN_TAT'], [11, 8, -6, -5, 'Đổi lịch, chuyển sang tháng sau', 0, 'HUY'],
  [10, 9, -1, 2, 'Hỏng điều hòa, chờ linh kiện', 1500000, 'DANG_XU_LY'], [19, 7, 12, 14, 'Bảo dưỡng định kỳ', 3000000, 'CHO_XU_LY'],
];
phong[9].sd = 'BAO_TRI';

// ---------- Đơn đặt phòng (100) ----------
const ban = phong.map(() => []); // các khoảng [nhận, trả) đã giữ
baoTri.forEach(([p, , a, b, , , tt]) => tt !== 'HUY' && ban[p - 1].push([a, b + 1]));
const trong = (p, a, b) => ban[p - 1].every(([x, y]) => !(a < y && x < b));
const don = [], ct = [], luuTru = [], huy = [], suDung = [], hoaDon = [], thanhToan = [], lichSu = [], veSinh = [];

function taoDon(tt, nhan, dem_, { phongs, soPhong = 1, datTruoc = nguyen(3, 12) } = {}) {
  const tra = nhan + dem_;
  let ds = phongs;
  if (!ds) {
    const ung = phong.filter((p) => trong(p.id, nhan, tra) && !(p.id === 20 && rnd() < 0.7));
    if (ung.length < soPhong) return false;
    ds = [];
    while (ds.length < soPhong) { const p = chon(ung).id; if (!ds.includes(p)) ds.push(p); }
  }
  ds.sort((a, b) => a - b);
  const huyRoi = tt === 'DA_HUY' || tt === 'KHONG_DEN';
  if (!huyRoi) ds.forEach((p) => ban[p - 1].push([nhan, tra]));
  const ma = don.length + 1, kh = nguyen(1, 50), le = chon(LT);
  const ngayDat = Math.min(nhan - datTruoc, -1);
  don.push([kh, le, luc(ngayDat, nguyen(8, 19), nguyen(0, 59)), ngay(nhan), ngay(tra), tt]);
  let mot = 0, dvTien = 0;
  const daVao = ['DANG_LUU_TRU', 'DA_TRA_PHONG'].includes(tt);
  const ghi = (cu, moi, t, ai = le) => lichSu.push([ma, ai, cu, moi, t]);
  ghi(null, 'CHO_XAC_NHAN', luc(ngayDat, 20));
  const daKhai = new Set([kh]);
  ds.forEach((pid, k) => {
    const p = phong[pid - 1], so = Math.min(p.suc, nguyen(1, 3));
    mot += p.gia;
    ct.push([ma, pid, p.gia, so, daVao ? luc(nhan, 14, 5 + k) : null, tt === 'DA_TRA_PHONG' ? luc(tra, 11, 30 + k) : null]);
    const mct = ct.length;
    if (daVao) {
      for (let i = 0; i < so; i++) {
        let g = k === 0 && i === 0 ? kh : nguyen(1, 50);
        if (!(k === 0 && i === 0)) { while (daKhai.has(g)) g = nguyen(1, 50); daKhai.add(g); }
        luuTru.push([mct, g]);
      }
      const lan = tt === 'DANG_LUU_TRU' ? 1 : nguyen(0, 3);
      for (let i = 0; i < lan; i++) {
        const d = nguyen(1, 13), sl = nguyen(1, 3), nd = tt === 'DANG_LUU_TRU' ? nhan : nguyen(nhan, tra - 1);
        suDung.push([mct, d, le, sl, dv[d - 1][2], luc(nd, nguyen(17, 21), nguyen(0, 59))]);
        dvTien += sl * dv[d - 1][2];
      }
    }
    if (tt === 'DA_TRA_PHONG') {
      const n = chon(BP);
      if (rnd() < 0.08) { // lần đầu kiểm tra không đạt, dọn lại
        veSinh.push([pid, n, luc(tra, 12, 0), luc(tra, 12, 40), 'KHONG_DAT']);
        veSinh.push([pid, n, luc(tra, 12, 50), luc(tra, 13, 15), 'DAT']);
      } else veSinh.push([pid, n, luc(tra, 12, nguyen(0, 20)), luc(tra, 12, nguyen(40, 59)), 'DAT']);
    }
  });
  const tienPhong = mot * dem_, coc = Math.round((tienPhong * 0.3) / 10000) * 10000 + 10000;
  const pt = () => chon(['TIEN_MAT', 'CHUYEN_KHOAN', 'THE']);
  if (tt === 'CHO_XAC_NHAN') return true;
  if (tt === 'DA_HUY') {
    const muon = ma % 2 === 0;              // một nửa hủy muộn (dưới 48 giờ) nên có phí
    const nHuy = muon ? nhan - 1 : Math.max(nhan - 4, ngayDat);
    const mien = !muon && nhan - nHuy >= 3;
    const phi = mien ? 0 : mot;
    thanhToan.push([ma, le, 'COC', coc, 'CHUYEN_KHOAN', luc(ngayDat, 21)]);
    ghi('CHO_XAC_NHAN', 'DA_XAC_NHAN', luc(ngayDat, 21, 10));
    huy.push([ma, le, luc(nHuy, 22), chon(['Khách đổi kế hoạch', 'Trùng lịch công tác', 'Chuyến bay bị hủy', 'Khách tìm được nơi khác']), phi]);
    ghi('DA_XAC_NHAN', 'DA_HUY', luc(nHuy, 22));
    if (coc > phi) thanhToan.push([ma, chon(KT), 'HOAN', coc - phi, 'CHUYEN_KHOAN', luc(nHuy, 22, 30)]);
    return true;
  }
  thanhToan.push([ma, le, 'COC', coc, 'CHUYEN_KHOAN', luc(ngayDat, 21)]);
  ghi('CHO_XAC_NHAN', 'DA_XAC_NHAN', luc(ngayDat, 21, 10));
  if (tt === 'KHONG_DEN') {
    huy.push([ma, le, luc(nhan + 1, 12, 5), 'Khách không đến', mot]);
    ghi('DA_XAC_NHAN', 'KHONG_DEN', luc(nhan + 1, 12, 5), null);
    if (coc > mot) thanhToan.push([ma, chon(KT), 'HOAN', coc - mot, 'CHUYEN_KHOAN', luc(nhan + 1, 12, 5)]);
    return true;
  }
  if (daVao) ghi('DA_XAC_NHAN', 'DANG_LUU_TRU', luc(nhan, 14, 5));
  if (tt === 'DA_TRA_PHONG') {
    const muon = ma % 9 === 0;              // vài đơn trả muộn 30%
    const giam = ma % 7 === 0 ? 100000 : 0;
    const phuThu = muon ? Math.round(mot * 0.3) : 0;
    const tong = tienPhong + dvTien + phuThu - giam;
    const h = muon ? 13 : 11;
    if (muon) ct.filter((c) => c[0] === ma).forEach((c, k) => { c[5] = luc(tra, 13, 30 + k); });
    if (muon) veSinh.filter((v) => v[2].raw.includes(`${tra} DAY`) && ds.includes(v[0])).forEach((v) => { v[2] = luc(tra, 14, 0); v[3] = luc(tra, 14, 45); });
    hoaDon.push([ma, le, luc(tra, h, 15), tienPhong, dvTien, phuThu, giam, tong, 'DA_THANH_TOAN']);
    if (tong > coc) thanhToan.push([ma, rnd() < 0.5 ? le : chon(KT), 'THANH_TOAN', tong - coc, pt(), luc(tra, h, 25)]);
    ghi('DANG_LUU_TRU', 'DA_TRA_PHONG', luc(tra, h, 30));
  }
  if (tt === 'DANG_LUU_TRU') ds.forEach((p) => { phong[p - 1].sd = 'DANG_SU_DUNG'; });
  return true;
}
// Hiện tại và tương lai: đặt trước để giữ chỗ.
const htai = [
  () => taoDon('DANG_LUU_TRU', -2, 2, { phongs: [3] }), () => taoDon('DANG_LUU_TRU', -3, 3, { phongs: [12, 13] }), // trả hôm nay
  () => taoDon('DANG_LUU_TRU', -1, 3, { phongs: [6] }), () => taoDon('DANG_LUU_TRU', -1, 2, { phongs: [15] }),
  () => taoDon('DANG_LUU_TRU', -2, 5, { phongs: [17] }), () => taoDon('DANG_LUU_TRU', -4, 6, { phongs: [8] }),
  () => taoDon('DA_XAC_NHAN', 0, 2, { phongs: [4] }), () => taoDon('DA_XAC_NHAN', 0, 3, { phongs: [14, 16] }),
  () => taoDon('DA_XAC_NHAN', 0, 1, { phongs: [2] }), // phòng 102 đang cần dọn -> demo không cho nhận phòng
  () => taoDon('DA_XAC_NHAN', 2, 3, { phongs: [5] }), () => taoDon('DA_XAC_NHAN', 5, 2, { phongs: [18] }),
  () => taoDon('DA_XAC_NHAN', 7, 4, { phongs: [6, 7] }), () => taoDon('DA_XAC_NHAN', 10, 2, { phongs: [20] }),
  () => taoDon('CHO_XAC_NHAN', 1, 2, { phongs: [1] }), () => taoDon('CHO_XAC_NHAN', 3, 2, { phongs: [9] }),
  () => taoDon('CHO_XAC_NHAN', 6, 3, { phongs: [15, 16] }), () => taoDon('CHO_XAC_NHAN', 14, 2, { phongs: [12] }),
];
const ke = [...Array(68).fill('DA_TRA_PHONG'), ...Array(10).fill('DA_HUY'), ...Array(5).fill('KHONG_DEN')];
for (let i = ke.length - 1; i > 0; i--) { const j = nguyen(0, i); [ke[i], ke[j]] = [ke[j], ke[i]]; }
// Đặt chỗ hiện tại vào lịch trước, nhưng đánh số đơn sau để mã đơn tăng theo thời gian.
[[3, -2, 0], [12, -3, 0], [13, -3, 0], [6, -1, 2], [15, -1, 1], [17, -2, 3], [8, -4, 2]].forEach(([p, a, b]) => ban[p - 1].push([a, b]));
ke.forEach((tt, i) => {
  const goc = -84 + Math.floor((i * 78) / ke.length);
  for (let lan = 0; lan < 200; lan++) {
    const d = nguyen(1, 5);
    const nhan = Math.min(goc + nguyen(0, 3), -1 - d);
    if (taoDon(tt, nhan, d, { soPhong: rnd() < 0.35 ? nguyen(2, 3) : 1 })) return;
  }
  throw new Error('Không xếp được đơn');
});
htai.forEach((f) => f());
// Phòng cần dọn / đang dọn.
phong[1].vs = 'CAN_DON'; phong[10].vs = 'CAN_DON'; phong[17].vs = 'DANG_DON';
veSinh.push([2, 7, null, null, 'CHO_DON'], [18, 8, luc(0, 0, 1), null, 'DANG_DON']);

ra.push(`-- =====================================================================
-- 02. DỮ LIỆU MẪU (tệp sinh tự động bởi database/cong_cu/tao_du_lieu_mau.mjs)
-- Nạp trước khi tạo trigger vì đây là dữ liệu lịch sử, đã đủ lịch sử và trạng thái.
-- Mật khẩu của mọi tài khoản mẫu: Khachsan@123
-- =====================================================================
SET NAMES utf8mb4;
USE qlks;
SET @d = CURDATE();
SET @mk = '${process.env.MK_HASH}';
START TRANSACTION;
`);
bang('KHACH_HANG', 'HoTen, CCCD_HoChieu, SDT, Email, QuocTich, NgaySinh', khach);
bang('NHAN_VIEN', 'HoTen, ChucVu, SDT, Email, TrangThai', nhanVien);
bang('TAI_KHOAN', 'TenDangNhap, MatKhauHash, VaiTro, MaNV, TrangThai', taiKhoan);
bang('LOAI_PHONG', 'TenLoai, SucChua, SoGiuong, GiaNiemYet, MoTa', loai);
bang('PHONG', 'SoPhong, Tang, MaLoai, TrangThaiSuDung, TrangThaiVeSinh', phong.map((p) => [p.so, p.tang, p.loai, p.sd, p.vs]));
bang('DICH_VU', 'TenDV, DonViTinh, DonGia, TrangThai', dv);
bang('BAO_TRI', 'MaPhong, MaNV, TuNgay, DenNgay, NoiDung, ChiPhi, TrangThai', baoTri.map(([p, n, a, b, ...r]) => [p, n, ngay(a), ngay(b), ...r]));
bang('DAT_PHONG', 'MaKH, MaNV, NgayDat, NgayNhanDuKien, NgayTraDuKien, TrangThai', don);
bang('CT_DAT_PHONG', 'MaDP, MaPhong, DonGia, SoKhach, ThoiDiemCheckIn, ThoiDiemCheckOut', ct);
bang('LUU_TRU_KHACH', 'MaCTDP, MaKH', luuTru);
bang('HUY_PHONG', 'MaDP, MaNV, ThoiDiemHuy, LyDo, PhiHuy', huy);
bang('SU_DUNG_DV', 'MaCTDP, MaDV, MaNV, SoLuong, DonGia, ThoiDiem', suDung);
bang('HOA_DON', 'MaDP, MaNV, NgayLap, TienPhong, TienDichVu, PhuThu, GiamGia, TongTien, TrangThai', hoaDon);
bang('THANH_TOAN', 'MaDP, MaNV, LoaiGiaoDich, SoTien, PhuongThuc, ThoiDiem', thanhToan);
bang('LICH_SU_DAT_PHONG', 'MaDP, MaNV, TrangThaiCu, TrangThaiMoi, ThoiDiem', lichSu);
bang('VE_SINH', 'MaPhong, MaNV, BatDau, KetThuc, KetQua', veSinh);
ra.push('COMMIT;');
if (!process.env.MK_HASH) throw new Error('Đặt biến MK_HASH là chuỗi băm bcrypt của mật khẩu mẫu.');
writeFileSync(fileURLToPath(new URL('../init/02_du_lieu_mau.sql', import.meta.url)), ra.join('\n') + '\n');
console.log('Đã sinh dữ liệu:', { khach: khach.length, don: don.length, hoaDon: hoaDon.length, luuTru: luuTru.length, suDung: suDung.length, thanhToan: thanhToan.length, veSinh: veSinh.length, huy: huy.length });
