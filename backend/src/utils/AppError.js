/**
 * Loi nghiep vu co kem HTTP status code.
 * Controller chi can `throw new AppError(409, 'Het phong')`, errorHandler se tra ve
 * { message } dung status - khop voi cach js/api.js cua Frontend doc loi (data.message).
 */
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = AppError;
