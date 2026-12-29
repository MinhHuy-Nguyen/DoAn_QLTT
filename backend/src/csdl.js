import mysql from 'mysql2/promise';
import { cauHinh } from './cau-hinh.js';

const pools = Object.fromEntries(
  Object.entries(cauHinh.nguoiDungDb).map(([vaiTro, tk]) => [
    vaiTro,
    // allowPublicKeyRetrieval: chấp nhận được vì backend và MySQL nói chuyện trong mạng nội bộ của Docker.
    mysql.createPool({ ...cauHinh.csdl, ...tk, allowPublicKeyRetrieval: true, connectionLimit: 5, charset: 'utf8mb4', dateStrings: true, decimalNumbers: true }),
  ]),
);

const loiKhoa = new Set(['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT']);

/** Bộ truy vấn chạy bằng quyền MySQL của một vai trò. */
export function csdl(vaiTro) {
  const pool = pools[vaiTro];
  const chay = async (sql, thamSo = []) => (await pool.query(sql, thamSo))[0];
  return {
    chay,
    mot: async (sql, thamSo) => (await chay(sql, thamSo))[0] ?? null,
    /** Gọi thủ tục, trả về tập kết quả đầu tiên. Bị deadlock thì thử lại tối đa 2 lần. */
    async goi(ten, ...thamSo) {
      const sql = `CALL ${ten}(${thamSo.map(() => '?').join(', ')})`;
      for (let lan = 0; ; lan++) {
        try {
          const kq = await chay(sql, thamSo);
          return Array.isArray(kq) ? kq[0] : [];
        } catch (loi) {
          if (lan >= 2 || !loiKhoa.has(loi.code)) throw loi;
        }
      }
    },
  };
}
