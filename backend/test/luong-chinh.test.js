// Kiểm thử tích hợp qua API trên cơ sở dữ liệu mẫu MỚI KHỞI TẠO. Chạy: docker compose exec backend npm test
// Bài kiểm thử có ghi dữ liệu; xem README để đưa dữ liệu về ban đầu.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';

const GOC = process.env.API_URL ?? 'http://127.0.0.1:4000/api';
const token = {};
async function goi(vai, cach, duong, than) {
  const r = await fetch(GOC + duong, {
    method: cach,
    headers: { ...(token[vai] && { authorization: `Bearer ${token[vai]}` }), ...(than && !(than instanceof FormData) && { 'content-type': 'application/json' }) },
    body: than instanceof FormData ? than : than && JSON.stringify(than),
  });
  const chu = await r.text();
  let d; try { d = JSON.parse(chu); } catch { d = chu; }
  return { ma: r.status, d };
}
const ok = async (...a) => { const r = await goi(...a); assert.ok(r.ma < 300, `${a[1]} ${a[2]} -> ${r.ma} ${JSON.stringify(r.d)}`); return r.d; };
const hong = async (ma, mau, ...a) => { const r = await goi(...a); assert.equal(r.ma, ma, JSON.stringify(r.d)); if (mau) assert.match(r.d.loi, mau); };
let homNay;
const cong = (n) => { const d = new Date(`${homNay}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const phong = async (so) => (await ok('quanly', 'GET', '/phong')).find((p) => p.SoPhong === so);
const dat = (MaKH, nhan, tra, ds, vai = 'letan') => goi(vai, 'POST', '/dat-phong', { MaKH, NgayNhan: nhan, NgayTra: tra, Phong: ds });
const datOk = async (...a) => { const r = await dat(...a); assert.equal(r.ma, 201, JSON.stringify(r.d)); return r.d.MaDP; };
const tra = (id, LoaiGiaoDich, SoTien, vai = 'letan') => ['POST', `/dat-phong/${id}/thanh-toan`, { LoaiGiaoDich, SoTien, PhuongThuc: 'TIEN_MAT' }];

before(async () => {
  for (const u of ['quanly', 'letan', 'ketoan', 'buongphong'])
    token[u] = (await ok(null, 'POST', '/xac-thuc/dang-nhap', { TenDangNhap: u, MatKhau: 'Khachsan@123' })).token;
  homNay = (await ok('letan', 'GET', '/bao-cao/tong-quan')).HomNay;
});

test('TV1: xác thực và phân quyền', async () => {
  await hong(401, /không đúng/, null, 'POST', '/xac-thuc/dang-nhap', { TenDangNhap: 'quanly', MatKhau: 'sai' });
  await hong(401, null, null, 'GET', '/phong');
  await hong(403, null, 'buongphong', 'GET', '/dat-phong');
  await hong(403, null, 'buongphong', 'GET', '/khach-hang');
  await hong(403, null, 'letan', 'GET', `/bao-cao/doanh-thu?tu=${homNay}&den=${homNay}`);
  await hong(403, null, 'letan', 'GET', '/nhan-vien');
  await hong(403, null, 'ketoan', 'POST', '/dat-phong', {});
  await hong(403, null, 'ketoan', 'GET', '/sao-luu');
  const p = (await ok('buongphong', 'GET', '/phong'))[0];
  assert.ok(!('TenKhach' in p) && !('GiaNiemYet' in p));
});

test('TV1: khách trùng CCCD bị chặn, nhập xuất CSV', async () => {
  const k = { HoTen: 'Khách Thử', CCCD_HoChieu: 'TEST000001', SDT: '0901234567', Email: '', QuocTich: '', NgaySinh: '' };
  await ok('letan', 'POST', '/khach-hang', k);
  await hong(409, /CCCD/, 'letan', 'POST', '/khach-hang', k);
  await hong(400, /điện thoại/, 'letan', 'POST', '/khach-hang', { ...k, CCCD_HoChieu: 'TEST000002', SDT: 'abc' });
  const f = new FormData();
  f.append('tep', new Blob(['\ufeffHoTen,CCCD_HoChieu,SDT,Email,QuocTich,NgaySinh\nNgười Nhập,TEST000003,0901111111,,,1990-02-03\nTrùng,TEST000001,0901111112,,,\nSai ngày,TEST000004,0901111113,,,1990-02-31\n']), 'k.csv');
  const kq = await ok('letan', 'POST', '/khach-hang/nhap', f);
  assert.equal(kq.thanhCong, 1);
  assert.deepEqual(kq.loi.map((l) => l.dong), [3, 4]);
  assert.match(await ok('letan', 'GET', '/khach-hang/xuat'), /Người Nhập,TEST000003/);
  assert.equal((await ok('letan', 'GET', '/khach-hang?q=%25')).tong, 0, 'ký tự % không được coi là đại diện');
});

test('TV1: nhân viên nghỉ việc thì tài khoản bị khóa ngay', async () => {
  const t = (await ok(null, 'POST', '/xac-thuc/dang-nhap', { TenDangNhap: 'letan3', MatKhau: 'Khachsan@123' })).token;
  token.letan3 = t;
  await ok('letan3', 'GET', '/xac-thuc/toi');
  const nv = (await ok('quanly', 'GET', '/nhan-vien')).find((n) => n.TenDangNhap === 'letan3');
  await ok('quanly', 'PUT', `/nhan-vien/${nv.MaNV}`, { ...nv, TrangThai: 'NGHI_VIEC' });
  await hong(401, /khóa/, 'letan3', 'GET', '/xac-thuc/toi');
  await hong(409, /nghỉ việc/, 'quanly', 'PUT', `/nhan-vien/${nv.MaNV}/tai-khoan`, { VaiTro: 'LE_TAN', TrangThai: 'HOAT_DONG' });
  await ok('quanly', 'PUT', `/nhan-vien/${nv.MaNV}`, { ...nv, TrangThai: 'DANG_LAM' });
  await ok('quanly', 'PUT', `/nhan-vien/${nv.MaNV}/tai-khoan`, { VaiTro: 'LE_TAN', TrangThai: 'HOAT_DONG' });
  await ok('letan3', 'GET', '/xac-thuc/toi');
});

test('TV2: phòng, giá, phòng trống', async () => {
  await hong(409, /tồn tại/, 'quanly', 'POST', '/phong', { SoPhong: '101', Tang: 1, MaLoai: 1 });
  const trong = await ok('letan', 'GET', `/phong/trong?nhan=${homNay}&tra=${cong(1)}`);
  assert.ok(trong.length > 0 && !trong.some((p) => p.SoPhong === '302'), 'phòng bảo trì 302 không được xuất hiện');
  assert.ok(!trong.some((p) => p.TrangThaiSuDung === 'DANG_SU_DUNG' && p.SoPhong === '202'));
  // Đổi giá không ảnh hưởng đơn cũ
  const p = await phong('103');
  const ma = await datOk(1, cong(40), cong(42), [{ MaPhong: p.MaPhong, SoKhach: 2 }]);
  const loai = (await ok('quanly', 'GET', '/phong/loai')).find((l) => l.MaLoai === p.MaLoai);
  await ok('quanly', 'PUT', `/phong/loai/${loai.MaLoai}`, { ...loai, GiaNiemYet: 999000 });
  assert.equal((await ok('letan', 'GET', `/dat-phong/${ma}`)).phong[0].DonGia, loai.GiaNiemYet);
  await ok('quanly', 'PUT', `/phong/loai/${loai.MaLoai}`, loai);
});

test('TV3: chống trùng phòng, sức chứa, ngày; hai đơn đồng thời', async () => {
  const p = await phong('301');
  const a = await datOk(2, cong(50), cong(53), [{ MaPhong: p.MaPhong, SoKhach: 2 }]);
  await hong(409, /đã được giữ/, 'letan', 'POST', '/dat-phong', { MaKH: 3, NgayNhan: cong(52), NgayTra: cong(54), Phong: [{ MaPhong: p.MaPhong, SoKhach: 1 }] });
  await datOk(3, cong(53), cong(54), [{ MaPhong: p.MaPhong, SoKhach: 1 }]); // nhận đúng ngày trả: hợp lệ
  await hong(409, /sức chứa/, 'letan', 'POST', '/dat-phong', { MaKH: 3, NgayNhan: cong(60), NgayTra: cong(61), Phong: [{ MaPhong: p.MaPhong, SoKhach: 5 }] });
  await hong(409, /sau ngày nhận/, 'letan', 'POST', '/dat-phong', { MaKH: 3, NgayNhan: cong(60), NgayTra: cong(60), Phong: [{ MaPhong: p.MaPhong, SoKhach: 1 }] });
  await hong(409, /quá khứ/, 'letan', 'POST', '/dat-phong', { MaKH: 3, NgayNhan: cong(-1), NgayTra: cong(2), Phong: [{ MaPhong: p.MaPhong, SoKhach: 1 }] });
  await hong(409, /không còn trống/, 'letan', 'POST', `/dat-phong/${a}/doi-ngay`, { NgayNhan: cong(50), NgayTra: cong(54) });
  const q = await phong('304');
  const kq = await Promise.all(Array.from({ length: 10 }, (_, i) => dat(i + 1, cong(70), cong(72), i % 2
    ? [{ MaPhong: p.MaPhong, SoKhach: 1 }, { MaPhong: q.MaPhong, SoKhach: 1 }] : [{ MaPhong: q.MaPhong, SoKhach: 1 }, { MaPhong: p.MaPhong, SoKhach: 1 }])));
  assert.equal(kq.filter((x) => x.ma === 201).length, 1);
  assert.equal(kq.filter((x) => x.ma === 409).length, 9);
});

test('TV3: hủy đơn miễn phí khi chưa xác nhận hoặc trước 48 giờ, thu 1 đêm nếu muộn, hoàn cọc', async () => {
  const p = await phong('301');
  const xa = await datOk(4, cong(80), cong(82), [{ MaPhong: p.MaPhong, SoKhach: 1 }]);
  await ok('letan', ...tra(xa, 'COC', 480000));
  assert.deepEqual(await ok('letan', 'POST', `/dat-phong/${xa}/huy`, { LyDo: 'Đổi kế hoạch' }), { PhiHuy: 0, ConPhaiTra: 0 });
  const x = await ok('letan', 'GET', `/dat-phong/${xa}`);
  assert.equal(x.thanhToan.at(-1).LoaiGiaoDich, 'HOAN');
  assert.equal(x.thanhToan.at(-1).SoTien, 480000);
  const g = await phong('401');
  const cho = await datOk(4, homNay, cong(1), [{ MaPhong: g.MaPhong, SoKhach: 1 }]); // chưa xác nhận: miễn phí dù sát giờ
  await ok('letan', ...tra(cho, 'COC', 500000));
  assert.equal((await ok('letan', 'GET', `/dat-phong/${cho}`)).don.PhiHuyHienTai, 0);
  assert.deepEqual(await ok('letan', 'POST', `/dat-phong/${cho}/huy`, { LyDo: 'Đổi ý' }), { PhiHuy: 0, ConPhaiTra: 0 });
  assert.equal((await ok('letan', 'GET', `/dat-phong/${cho}`)).thanhToan.at(-1).SoTien, 500000); // hoàn đủ cọc
  const gan = await datOk(4, homNay, cong(1), [{ MaPhong: g.MaPhong, SoKhach: 1 }]);
  await ok('letan', ...tra(gan, 'COC', 330000));
  await ok('letan', 'POST', `/dat-phong/${gan}/xac-nhan`);
  assert.deepEqual(await ok('letan', 'POST', `/dat-phong/${gan}/huy`, { LyDo: 'Bận' }), { PhiHuy: 1100000, ConPhaiTra: 770000 });
  await hong(409, /chưa nhận phòng/, 'letan', 'POST', `/dat-phong/${gan}/huy`, { LyDo: 'Lần nữa' });
  await ok('ketoan', ...tra(gan, 'THANH_TOAN', 770000)); // thu phí hủy
});

test('Luồng chính: đặt, cọc, xác nhận, nhận phòng, dịch vụ, hóa đơn, thanh toán, trả phòng, dọn phòng', async () => {
  const p = await phong('403'); // Deluxe Hướng Biển 1.400.000đ, đang trống? dùng phòng còn trống nếu bận
  const trong = await ok('letan', 'GET', `/phong/trong?nhan=${homNay}&tra=${cong(2)}`);
  const c = trong.find((t) => t.TrangThaiVeSinh === 'SACH' && t.TrangThaiSuDung === 'TRONG' && t.MaPhong !== p.MaPhong);
  assert.ok(c, 'cần một phòng sạch và trống');
  const id = await datOk(5, homNay, cong(2), [{ MaPhong: c.MaPhong, SoKhach: 1 }]);
  const tienPhong = c.GiaNiemYet * 2, coc = Math.round(tienPhong * 0.3);
  await hong(409, /đã xác nhận/, 'letan', 'POST', `/dat-phong/${id}/check-in`);
  await hong(409, /cọc tối thiểu/, 'letan', 'POST', `/dat-phong/${id}/xac-nhan`);
  await hong(409, /vượt quá/, 'letan', ...tra(id, 'COC', tienPhong + 1));
  await ok('letan', ...tra(id, 'COC', coc));
  await ok('letan', 'POST', `/dat-phong/${id}/xac-nhan`);
  let d = await ok('letan', 'GET', `/dat-phong/${id}`);
  const ct = d.phong[0].MaCTDP;
  await hong(409, /đang lưu trú/, 'letan', 'POST', `/dat-phong/chi-tiet/${ct}/dich-vu`, { MaDV: 1, SoLuong: 1 });
  await ok('letan', 'POST', `/dat-phong/${id}/check-in`);
  assert.equal((await phong(c.SoPhong)).TrangThaiSuDung, 'DANG_SU_DUNG');
  await hong(409, /đủ số khách/, 'letan', 'POST', `/dat-phong/chi-tiet/${ct}/khach`, { MaKH: 9 });
  await ok('letan', 'POST', `/dat-phong/chi-tiet/${ct}/dich-vu`, { MaDV: 1, SoLuong: 2 }); // 2 x 150.000
  await hong(409, /ngừng bán/, 'letan', 'POST', `/dat-phong/chi-tiet/${ct}/dich-vu`, { MaDV: 14, SoLuong: 1 });
  await hong(409, /Chưa lập hóa đơn/, 'letan', 'POST', `/dat-phong/${id}/check-out`);
  let hd = await ok('ketoan', 'POST', `/dat-phong/${id}/hoa-don`, { GiamGia: 50000 });
  assert.equal(hd.TongTien, tienPhong + 300000 - 50000);
  await ok('letan', 'POST', `/dat-phong/chi-tiet/${ct}/dich-vu`, { MaDV: 3, SoLuong: 1 }); // 15.000
  await hong(409, /lập lại hóa đơn/, 'letan', 'POST', `/dat-phong/${id}/check-out`);
  hd = await ok('letan', 'POST', `/dat-phong/${id}/hoa-don`, { GiamGia: 50000 });
  assert.equal(hd.TongTien, tienPhong + 315000 - 50000);
  await hong(409, /chưa thanh toán đủ/, 'letan', 'POST', `/dat-phong/${id}/check-out`);
  const con = hd.TongTien - coc;
  await hong(409, /vượt quá số còn/, 'letan', ...tra(id, 'THANH_TOAN', con + 1));
  assert.equal((await ok('ketoan', ...tra(id, 'THANH_TOAN', 100000))).ConPhaiTra, con - 100000);
  assert.equal((await ok('ketoan', ...tra(id, 'THANH_TOAN', con - 100000))).ConPhaiTra, 0);
  await ok('letan', 'POST', `/dat-phong/${id}/check-out`);
  d = await ok('letan', 'GET', `/dat-phong/${id}`);
  assert.equal(d.hoaDon.TrangThai, 'DA_THANH_TOAN');
  assert.deepEqual(d.lichSu.map((l) => l.TrangThaiMoi), ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_LUU_TRU', 'DA_TRA_PHONG']);
  assert.ok(d.lichSu.every((l) => l.MaNV));
  // Dọn phòng
  assert.equal((await phong(c.SoPhong)).TrangThaiVeSinh, 'CAN_DON');
  await ok('buongphong', 'POST', '/buong-phong/ve-sinh', { MaPhong: c.MaPhong, MaNV: 7 });
  let vs = (await ok('buongphong', 'GET', '/buong-phong/ve-sinh')).canDon.find((v) => v.MaPhong === c.MaPhong);
  await hong(409, /thứ tự/, 'buongphong', 'POST', `/buong-phong/ve-sinh/${vs.MaVS}/ket-qua`, { KetQua: 'DAT' });
  await ok('buongphong', 'POST', `/buong-phong/ve-sinh/${vs.MaVS}/ket-qua`, { KetQua: 'DANG_DON' });
  await ok('buongphong', 'POST', `/buong-phong/ve-sinh/${vs.MaVS}/ket-qua`, { KetQua: 'KHONG_DAT' });
  assert.equal((await phong(c.SoPhong)).TrangThaiVeSinh, 'CAN_DON');
  await ok('buongphong', 'POST', '/buong-phong/ve-sinh', { MaPhong: c.MaPhong, MaNV: 7 });
  vs = (await ok('buongphong', 'GET', '/buong-phong/ve-sinh')).canDon.find((v) => v.MaPhong === c.MaPhong);
  await ok('buongphong', 'POST', `/buong-phong/ve-sinh/${vs.MaVS}/ket-qua`, { KetQua: 'DANG_DON' });
  await ok('buongphong', 'POST', `/buong-phong/ve-sinh/${vs.MaVS}/ket-qua`, { KetQua: 'DAT' });
  assert.equal((await phong(c.SoPhong)).TrangThaiVeSinh, 'SACH');
});

test('TV3: phòng chưa sạch không nhận được khách', async () => {
  const den = (await ok('letan', 'GET', '/bao-cao/tong-quan')).den.find((d) => d.DanhSachPhong === '102');
  await hong(409, /chưa sẵn sàng/, 'letan', 'POST', `/dat-phong/${den.MaDP}/check-in`);
});

test('TV6: bảo trì khóa phòng, tự phân công dọn phòng', async () => {
  const p = await phong('504');
  await hong(409, /có khách, có đơn/, 'buongphong', 'POST', '/buong-phong/bao-tri', { MaPhong: p.MaPhong, TuNgay: cong(9), DenNgay: cong(10), NoiDung: 'Trùng đơn' });
  await ok('buongphong', 'POST', '/buong-phong/bao-tri', { MaPhong: p.MaPhong, TuNgay: cong(90), DenNgay: cong(91), NoiDung: 'Định kỳ' });
  const co = async (a, b) => (await ok('letan', 'GET', `/phong/trong?nhan=${a}&tra=${b}`)).some((x) => x.SoPhong === '504');
  assert.equal(await co(cong(91), cong(92)), false);
  assert.equal(await co(cong(92), cong(93)), true);
  const bt = (await ok('buongphong', 'GET', '/buong-phong/bao-tri')).find((b) => b.SoPhong === '302' && b.TrangThai === 'DANG_XU_LY');
  await ok('buongphong', 'POST', `/buong-phong/bao-tri/${bt.MaBT}/hoan-tat`, { ChiPhi: 1800000 });
  const s = await phong('302');
  assert.deepEqual([s.TrangThaiSuDung, s.TrangThaiVeSinh], ['TRONG', 'CAN_DON']);
  assert.ok((await ok('buongphong', 'POST', '/buong-phong/ve-sinh/tu-dong')).SoPhongDaPhanCong >= 1);
});

test('TV5: báo cáo khớp với hóa đơn', async () => {
  const kh = `tu=${cong(-100)}&den=${homNay}`;
  const dt = await ok('ketoan', 'GET', `/bao-cao/doanh-thu?${kh}`);
  const lp = await ok('ketoan', 'GET', `/bao-cao/loai-phong?${kh}`);
  const dv = await ok('ketoan', 'GET', `/bao-cao/dich-vu?${kh}`);
  const tong = (ds, c) => ds.reduce((s, x) => s + x[c], 0);
  let hd = [], trang = 1, t;
  do { t = await ok('ketoan', 'GET', `/dat-phong/hoa-don?trangThai=DA_THANH_TOAN&trang=${trang++}`); hd.push(...t.dong); } while (hd.length < t.tong);
  assert.equal(tong(dt, 'DoanhThu'), tong(hd, 'TongTien'));
  assert.equal(tong(dt, 'TienPhong'), tong(lp, 'TienPhong'));
  assert.equal(tong(dt, 'TienDichVu'), tong(dv, 'DoanhThu'));
  assert.equal((await ok('ketoan', 'GET', `/bao-cao/cong-suat?${kh}`)).length, 101);
  assert.ok((await ok('ketoan', 'GET', `/bao-cao/ty-le-huy?${kh}`)).length >= 3);
});

test('Rà soát: mật khẩu có khoảng trắng, đổi mật khẩu thì phiên cũ hết hạn', async () => {
  const vao = async (MatKhau) => (await ok(null, 'POST', '/xac-thuc/dang-nhap', { TenDangNhap: 'letan2', MatKhau })).token;
  token.cu = await vao('Khachsan@123');
  token.letan2 = await vao('Khachsan@123');
  const doi = await ok('letan2', 'POST', '/xac-thuc/doi-mat-khau', { MatKhauCu: 'Khachsan@123', MatKhauMoi: 'mat khau 123 ' });
  await hong(401, null, 'cu', 'GET', '/xac-thuc/toi');
  token.letan2 = doi.token;
  await ok('letan2', 'GET', '/xac-thuc/toi');
  await vao('mat khau 123 ');
  await ok('letan2', 'POST', '/xac-thuc/doi-mat-khau', { MatKhauCu: 'mat khau 123 ', MatKhauMoi: 'Khachsan@123' });
});

test('Rà soát: sửa loại phòng bị lỗi thì giá không đổi', async () => {
  const [a, b] = await ok('quanly', 'GET', '/phong/loai');
  await hong(409, /trùng/, 'quanly', 'PUT', `/phong/loai/${a.MaLoai}`, { ...a, TenLoai: b.TenLoai, GiaNiemYet: 777000 });
  assert.equal((await ok('quanly', 'GET', '/phong/loai')).find((l) => l.MaLoai === a.MaLoai).GiaNiemYet, a.GiaNiemYet);
});

test('Rà soát: nhập CSV phân cách bằng dấu chấm phẩy, ngày sinh tương lai', async () => {
  const f = new FormData();
  f.append('tep', new Blob([`HoTen;CCCD_HoChieu;SDT;Email;QuocTich;NgaySinh\nTừ Excel;TEST000010;0901111111;;;1990-02-03\n\nTương lai;TEST000011;0901111111;;;${cong(5)}\n`]), 'k.csv');
  const kq = await ok('letan', 'POST', '/khach-hang/nhap', f);
  assert.equal(kq.thanhCong, 1);
  assert.deepEqual(kq.loi.map((l) => l.dong), [4]);
  const [k] = (await ok('letan', 'GET', '/khach-hang?q=TEST000010')).dong;
  await hong(400, /tương lai/, 'letan', 'PUT', `/khach-hang/${k.MaKH}`, { ...k, NgaySinh: cong(5) });
  await hong(400, /[Tt]ối đa|quá/, 'letan', 'GET', `/khach-hang?q=${'a'.repeat(101)}`);
});

test('Rà soát: hóa đơn cũ không tính doanh thu; trả phòng lúc đang dọn', async () => {
  const c = (await ok('letan', 'GET', `/phong/trong?nhan=${homNay}&tra=${cong(1)}`)).find((t) => t.TrangThaiVeSinh === 'SACH' && t.TrangThaiSuDung === 'TRONG');
  const id = await datOk(6, homNay, cong(1), [{ MaPhong: c.MaPhong, SoKhach: 1 }]);
  await ok('letan', ...tra(id, 'COC', c.GiaNiemYet));
  await ok('letan', 'POST', `/dat-phong/${id}/xac-nhan`);
  await ok('letan', 'POST', `/dat-phong/${id}/check-in`);
  assert.equal((await ok('letan', 'POST', `/dat-phong/${id}/hoa-don`, {})).TrangThai, 'DA_THANH_TOAN');
  const ct = (await ok('letan', 'GET', `/dat-phong/${id}`)).phong[0].MaCTDP;
  await ok('letan', 'POST', `/dat-phong/chi-tiet/${ct}/dich-vu`, { MaDV: 3, SoLuong: 1 });
  assert.equal((await ok('letan', 'GET', `/dat-phong/${id}`)).hoaDon.TrangThai, 'CHUA_THANH_TOAN');
  const hd = await ok('letan', 'POST', `/dat-phong/${id}/hoa-don`, {});
  await ok('letan', ...tra(id, 'THANH_TOAN', hd.TongTien - c.GiaNiemYet));
  // Khách báo dọn giữa kỳ, đang dọn dở thì trả phòng
  const viec = async () => (await ok('buongphong', 'GET', '/buong-phong/ve-sinh')).canDon.filter((v) => v.MaPhong === c.MaPhong);
  await ok('letan', 'POST', `/phong/${c.MaPhong}/can-don`);
  await ok('buongphong', 'POST', '/buong-phong/ve-sinh', { MaPhong: c.MaPhong, MaNV: 7 });
  await ok('buongphong', 'POST', `/buong-phong/ve-sinh/${(await viec())[0].MaVS}/ket-qua`, { KetQua: 'DANG_DON' });
  await ok('letan', 'POST', `/dat-phong/${id}/check-out`);
  await ok('buongphong', 'POST', '/buong-phong/ve-sinh', { MaPhong: c.MaPhong, MaNV: 7 });
  const ds = await viec();
  assert.deepEqual(ds.map((v) => v.KetQua), ['CHO_DON'], 'mỗi phòng chỉ có một việc dọn đang mở');
  await ok('buongphong', 'POST', `/buong-phong/ve-sinh/${ds[0].MaVS}/ket-qua`, { KetQua: 'DANG_DON' });
  await ok('buongphong', 'POST', `/buong-phong/ve-sinh/${ds[0].MaVS}/ket-qua`, { KetQua: 'DAT' });
  assert.equal((await phong(c.SoPhong)).TrangThaiVeSinh, 'SACH');
});

test('Sao lưu và phục hồi', async () => {
  const { Ten } = await ok('quanly', 'POST', '/sao-luu');
  await ok('letan', 'POST', '/khach-hang', { HoTen: 'Sau Sao Lưu', CCCD_HoChieu: 'TEST999999', SDT: '0901234567' });
  assert.equal((await ok('letan', 'GET', '/khach-hang?q=TEST999999')).tong, 1);
  await hong(400, /Tên tệp/, 'quanly', 'POST', '/sao-luu/..%2Fx.sql/phuc-hoi');
  await ok('quanly', 'POST', `/sao-luu/${Ten}/phuc-hoi`);
  assert.equal((await ok('letan', 'GET', '/khach-hang?q=TEST999999')).tong, 0);
  // Thủ tục, trigger và phân quyền vẫn hoạt động sau phục hồi
  await hong(409, /CCCD/, 'letan', 'POST', '/khach-hang', { HoTen: 'Trùng', CCCD_HoChieu: 'TEST000001', SDT: '0901234567' });
  const p = await phong('301');
  await hong(409, /đã được giữ/, 'letan', 'POST', '/dat-phong', { MaKH: 3, NgayNhan: cong(50), NgayTra: cong(51), Phong: [{ MaPhong: p.MaPhong, SoKhach: 1 }] });
});
