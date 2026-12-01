/* ==========================================================================
   src/middleware/errorHandler.js - Bat moi loi, tra ve JSON { message }
   Express 5 tu chuyen loi cua ham async ve day, controller khong can try/catch.
   ========================================================================== */
const AppError = require('../utils/AppError');

function notFound(req, res) {
  res.status(404).json({ message: `Không tìm thấy API: ${req.method} ${req.originalUrl}` });
}

// Ma loi PostgreSQL thuong gap -> thong bao than thien
const PG_ERRORS = {
  23505: [409, 'Dữ liệu bị trùng (vi phạm ràng buộc UNIQUE)'],
  23503: [400, 'Dữ liệu tham chiếu không tồn tại'],
  23514: [400, 'Dữ liệu không thỏa ràng buộc CHECK'],
  '22P02': [400, 'Dữ liệu sai định dạng'],
  '22007': [400, 'Ngày tháng không hợp lệ'],
  '22008': [400, 'Ngày tháng không hợp lệ'],
};

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message });
  }

  // Body JSON loi cu phap (express.json() nem ra)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Body JSON không hợp lệ' });
  }

  if (err.code && PG_ERRORS[err.code]) {
    const [status, message] = PG_ERRORS[err.code];
    return res.status(status).json({ message });
  }

  if (err.code === 'ECONNREFUSED' || err.code === '28P01' || err.code === '3D000') {
    console.error('[DB]', err.message);
    return res.status(503).json({ message: 'Không kết nối được cơ sở dữ liệu' });
  }

  console.error('[ERROR]', err);
  return res.status(500).json({ message: 'Lỗi máy chủ' });
}

module.exports = { notFound, errorHandler };
