import { randomBytes } from 'node:crypto';

const env = process.env;
const db = (ten, user, matKhau) => ({ user: env[`DB_${ten}_USER`] ?? user, password: env[`DB_${ten}_PASSWORD`] ?? matKhau });

if (!env.JWT_SECRET) console.warn('Chưa đặt JWT_SECRET: dùng khóa ngẫu nhiên, mọi người phải đăng nhập lại khi khởi động lại.');

export const cauHinh = {
  cong: Number(env.PORT ?? 4000),
  jwtSecret: env.JWT_SECRET || randomBytes(48).toString('hex'),
  thuMucSaoLuu: env.BACKUP_DIR ?? './backups',
  csdl: { host: env.DB_HOST ?? 'localhost', port: Number(env.DB_PORT ?? 3306), database: env.DB_NAME ?? 'qlks' },
  // Mỗi vai trò một người dùng MySQL, quyền được cấp trong database/init/07_phan_quyen.sql.
  nguoiDungDb: {
    QUAN_LY: db('QUANLY', 'app_quanly', 'QuanLy_Db#2026'),
    LE_TAN: db('LETAN', 'app_letan', 'LeTan_Db#2026'),
    BUONG_PHONG: db('BUONGPHONG', 'app_buongphong', 'BuongPhong_Db#2026'),
    KE_TOAN: db('KETOAN', 'app_ketoan', 'KeToan_Db#2026'),
    DANG_NHAP: db('DANGNHAP', 'app_dangnhap', 'DangNhap_Db#2026'),
  },
  saoLuu: db('SAOLUU', 'app_saoluu', 'SaoLuu_Db#2026'),
};
