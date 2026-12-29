import { Router } from 'express';
import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { cauHinh } from '../cau-hinh.js';
import { chi } from '../xac-thuc.js';
import { LoiApi } from '../loi.js';

const r = Router();
r.use(chi('QUAN_LY'));
const thuMuc = path.resolve(cauHinh.thuMucSaoLuu);
const TEN = /^qlks-[\w-]+\.sql$/;
let dangChay = false;
export const trangThai = { dangPhucHoi: false };

const ketNoi = () => ['-h', cauHinh.csdl.host, '-P', String(cauHinh.csdl.port), '-u', cauHinh.saoLuu.user, '--default-character-set=utf8mb4'];

/** Chạy mysqldump/mysql. Mật khẩu truyền qua biến môi trường để không lộ trong danh sách tiến trình. */
function chayLenh(lenh, thamSo, { vao, ra }) {
  return new Promise((xong, loi) => {
    const p = spawn(lenh, thamSo, { env: { ...process.env, MYSQL_PWD: cauHinh.saoLuu.password }, stdio: ['pipe', 'pipe', 'pipe'] });
    let err = '';
    let ghiXong = Promise.resolve();
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', loi);
    p.stdin.on('error', () => {}); // mysql thoát sớm: lỗi thật nằm ở mã thoát
    if (ra) ghiXong = new Promise((ok, hong) => { const f = createWriteStream(ra); f.on('finish', ok).on('error', hong); p.stdout.pipe(f); });
    else p.stdout.resume();
    if (vao) createReadStream(vao).on('error', loi).pipe(p.stdin); else p.stdin.end();
    p.on('close', async (ma) => {
      try { await ghiXong; } catch (e) { return loi(e); }
      if (ma === 0) xong(); else loi(new Error(`${lenh} thoát với mã ${ma}: ${err}`));
    });
  });
}

async function saoLuu(nhan = '') {
  await mkdir(thuMuc, { recursive: true });
  const luc = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).replace(/[-:]/g, '').replace(' ', '-');
  const ten = `qlks-${luc}${nhan}.sql`;
  const tam = path.join(thuMuc, `${ten}.tam`);
  try {
    await chayLenh('mysqldump', [...ketNoi(), '--single-transaction', '--routines', '--events', '--triggers', '--no-tablespaces', '--set-gtid-purged=OFF', cauHinh.csdl.database], { ra: tam });
    await rename(tam, path.join(thuMuc, ten));
  } catch (e) { await rm(tam, { force: true }); throw e; }
  return ten;
}

async function motLan(viec) {
  if (dangChay) throw new LoiApi(409, 'Đang có một lần sao lưu hoặc phục hồi khác, hãy đợi.');
  dangChay = true;
  try { return await viec(); } finally { dangChay = false; }
}
async function timTep(req) {
  const ten = req.params.ten;
  if (!TEN.test(ten)) throw new LoiApi(400, 'Tên tệp không hợp lệ.');
  const duongDan = path.join(thuMuc, ten);
  await stat(duongDan).catch(() => { throw new LoiApi(404, 'Không tìm thấy bản sao lưu.'); });
  return duongDan;
}

r.get('/', async (req, res) => {
  await mkdir(thuMuc, { recursive: true });
  const ds = await Promise.all((await readdir(thuMuc)).filter((t) => TEN.test(t)).map(async (Ten) => {
    const s = await stat(path.join(thuMuc, Ten));
    return { Ten, KichThuoc: s.size, ThoiDiem: s.mtime };
  }));
  res.json(ds.sort((a, b) => b.ThoiDiem - a.ThoiDiem));
});
r.post('/', async (req, res) => res.status(201).json({ Ten: await motLan(() => saoLuu()) }));
r.get('/:ten', async (req, res) => { const f = await timTep(req); res.download(f); });
r.post('/:ten/phuc-hoi', async (req, res) => {
  const tep = await timTep(req);
  const banTruoc = await motLan(async () => {
    const ban = await saoLuu('-truoc-phuc-hoi'); // để quay lại được nếu chọn nhầm
    trangThai.dangPhucHoi = true;
    try { await chayLenh('mysql', [...ketNoi(), cauHinh.csdl.database], { vao: tep }); } catch (e) {
      console.error('Phục hồi thất bại', e);
      throw new LoiApi(500, `Phục hồi không thành công, dữ liệu có thể chưa đầy đủ. Hãy phục hồi lại từ bản ${ban}.`);
    } finally { trangThai.dangPhucHoi = false; }
    return ban;
  });
  res.json({ ok: true, banTruoc });
});
export default r;
