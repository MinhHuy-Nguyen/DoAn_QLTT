import { ZodError } from 'zod';
import multer from 'multer';

export class LoiApi extends Error {
  constructor(ma, thongBao) { super(thongBao); this.ma = ma; }
}

const loiMysql = {
  ER_DUP_ENTRY: [409, 'Dữ liệu bị trùng với bản ghi đã có.'],
  ER_NO_REFERENCED_ROW_2: [400, 'Dữ liệu liên quan không tồn tại.'],
  ER_ROW_IS_REFERENCED_2: [409, 'Bản ghi đang được sử dụng ở nơi khác.'],
  ER_CHECK_CONSTRAINT_VIOLATED: [400, 'Dữ liệu không hợp lệ theo ràng buộc của hệ thống.'],
  ER_BAD_NULL_ERROR: [400, 'Thiếu dữ liệu bắt buộc.'],
  ER_DATA_TOO_LONG: [400, 'Dữ liệu nhập quá dài.'],
  ER_WARN_DATA_OUT_OF_RANGE: [400, 'Giá trị vượt quá giới hạn cho phép.'],
  ER_TABLEACCESS_DENIED_ERROR: [403, 'Vai trò của bạn không có quyền này trong cơ sở dữ liệu.'],
  ER_COLUMNACCESS_DENIED_ERROR: [403, 'Vai trò của bạn không có quyền này trong cơ sở dữ liệu.'],
  ER_PROCACCESS_DENIED_ERROR: [403, 'Vai trò của bạn không có quyền này trong cơ sở dữ liệu.'],
  ER_LOCK_DEADLOCK: [409, 'Có người đang thao tác cùng lúc, hãy thử lại.'],
  ER_LOCK_WAIT_TIMEOUT: [409, 'Có người đang thao tác cùng lúc, hãy thử lại.'],
};

export function dichLoi(loi) {
  if (loi instanceof LoiApi) return [loi.ma, loi.message];
  if (loi instanceof ZodError) return [400, loi.issues[0]?.message ?? 'Dữ liệu không hợp lệ.'];
  if (loi instanceof multer.MulterError) return [400, 'Tệp tải lên không hợp lệ hoặc quá lớn.'];
  if (loi.sqlState === '45000') return [409, loi.sqlMessage]; // SIGNAL từ thủ tục, trigger
  if (loiMysql[loi.code]) return loiMysql[loi.code];
  if (loi.type === 'entity.parse.failed') return [400, 'Nội dung gửi lên không phải JSON hợp lệ.'];
  if (loi.type === 'entity.too.large') return [413, 'Nội dung gửi lên quá lớn.'];
  return null;
}

// eslint-disable-next-line no-unused-vars
export function xuLyLoi(loi, req, res, next) {
  const kq = dichLoi(loi);
  if (!kq) console.error(`${req.method} ${req.path}`, loi);
  const [ma, thongBao] = kq ?? [500, 'Máy chủ gặp lỗi, hãy thử lại sau.'];
  if (res.headersSent) return res.destroy();
  res.status(ma).json({ loi: thongBao });
}
