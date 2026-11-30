/* ==========================================================================
   src/controllers/auth.controller.js - Dang ky, Dang nhap (JWT), Thong tin ca nhan
   ========================================================================== */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const { ROLES } = require('../middleware/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9}$/;
const REGISTERABLE_ROLES = [ROLES.CUSTOMER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING]; // ADMIN khong tu dang ky
const BCRYPT_ROUNDS = 10;

/** Chi tra cac truong an toan, KHONG bao gio tra password_hash ra ngoai */
function toPublicUser(u) {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
  };
}

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

/**
 * POST /api/auth/register
 * Body: { full_name, email, phone, password, role }
 * - CUSTOMER -> ACTIVE (dang nhap duoc ngay)
 * - RECEPTIONIST / HOUSEKEEPING -> PENDING (cho Admin duyet)
 */
async function register(req, res) {
  const body = req.body || {};
  const fullName = String(body.full_name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const password = typeof body.password === 'string' ? body.password : '';
  const role = body.role || ROLES.CUSTOMER;

  if (!fullName || !email || !phone || !password) {
    throw new AppError(400, 'Vui lòng nhập đầy đủ họ tên, email, số điện thoại và mật khẩu');
  }
  if (fullName.length > 100) throw new AppError(400, 'Họ tên tối đa 100 ký tự');
  if (!EMAIL_REGEX.test(email)) throw new AppError(400, 'Email không hợp lệ');
  if (!PHONE_REGEX.test(phone)) {
    throw new AppError(400, 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0');
  }
  if (password.length < 6) throw new AppError(400, 'Mật khẩu phải có ít nhất 6 ký tự');
  if (!REGISTERABLE_ROLES.includes(role)) {
    throw new AppError(400, 'Vai trò đăng ký không hợp lệ');
  }

  const existed = await db.query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (existed.rowCount > 0) throw new AppError(409, 'Email đã được sử dụng');

  const status = role === ROLES.CUSTOMER ? 'ACTIVE' : 'PENDING';
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const { rows } = await db.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, full_name, email, phone, role, status`,
    [fullName, email, phone, passwordHash, role, status]
  );

  res.status(201).json({
    message: status === 'ACTIVE' ? 'Đăng ký thành công' : 'Đã gửi yêu cầu, vui lòng chờ duyệt',
    user: toPublicUser(rows[0]),
  });
}

/**
 * POST /api/auth/login
 * Body: { email, password } -> { token, user }
 */
async function login(req, res) {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) throw new AppError(400, 'Vui lòng nhập email và mật khẩu');

  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];

  // Khach le tao tai quay co password_hash khong phai bcrypt -> khong dang nhap duoc.
  // Cung 1 thong bao cho "sai email" va "sai mat khau" de ke xau khong do duoc email nao ton tai.
  const hashLooksValid = user && user.password_hash && user.password_hash.startsWith('$2');
  const passwordOk = hashLooksValid && (await bcrypt.compare(password, user.password_hash));
  if (!passwordOk) throw new AppError(401, 'Email hoặc mật khẩu không đúng');

  if (user.status === 'PENDING') {
    throw new AppError(403, 'Tài khoản đang chờ Quản trị viên duyệt');
  }
  if (user.status === 'REJECTED') {
    throw new AppError(403, 'Yêu cầu cấp quyền của tài khoản đã bị từ chối');
  }

  res.json({ token: signToken(user), user: toPublicUser(user) });
}

/** GET /api/auth/me -> thong tin user dang dang nhap (req.user do verifyToken gan) */
async function me(req, res) {
  res.json(toPublicUser(req.user));
}

module.exports = { register, login, me, toPublicUser };
