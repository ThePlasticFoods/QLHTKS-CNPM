/* ==========================================================================
   src/controllers/booking.controller.js - API loi cua he thong
   Tim phong trong, Tao/Xac nhan/Huy don dat phong, Check-in (gan phong), Check-out
   ========================================================================== */
const db = require('../config/db');
const AppError = require('../utils/AppError');
const { ROLES } = require('../middleware/auth');
const { isValidYmd, calcNights } = require('../utils/dates');
const { getAvailability } = require('../utils/availability');

const MAX_NIGHTS = 30;
const PHONE_REGEX = /^0\d{9}$/;
const STAFF_ROLES = [ROLES.RECEPTIONIST, ROLES.ADMIN];
const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'];

/* ---------------------------- Ham ho tro ---------------------------- */

const isStaff = (user) => STAFF_ROLES.includes(user.role);

/** 'YYYY-MM-DD' -> 'dd/mm/yyyy' cho thong bao loi */
const viDate = (ymd) => ymd.split('-').reverse().join('/');

function toPositiveInt(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Ngay hom nay theo dong ho cua PostgreSQL (cung nguon voi CURRENT_DATE trong seed.sql) */
async function getToday(client) {
  const { rows } = await client.query('SELECT CURRENT_DATE::text AS today');
  return rows[0].today;
}

/** Kiem tra khoang ngay luu tru, dung chung cho tim phong & dat phong */
function validateStay(checkIn, checkOut) {
  if (!isValidYmd(checkIn) || !isValidYmd(checkOut)) {
    throw new AppError(400, 'Ngày nhận/trả phòng phải có dạng YYYY-MM-DD');
  }
  if (checkOut <= checkIn) throw new AppError(400, 'Ngày trả phòng phải sau ngày nhận phòng');
  if (calcNights(checkIn, checkOut) > MAX_NIGHTS) {
    throw new AppError(400, `Mỗi đơn chỉ được đặt tối đa ${MAX_NIGHTS} đêm`);
  }
}

/*
 * Cau SELECT tra ve don dat phong "day du" dung format ma Frontend (mock-data.js) dang dung:
 * cac cot cua bookings + customer_name, customer_phone, customer{}, room_type{}, room{},
 * invoice_status, invoice_id, nights.
 */
const BOOKING_DETAIL_SQL = `
  SELECT b.id, b.customer_id, b.room_type_id, b.room_id, b.check_in_date, b.check_out_date,
         b.guest_count, b.status, b.created_at,
         (b.check_out_date - b.check_in_date) AS nights,
         u.full_name AS customer_name,
         u.phone     AS customer_phone,
         json_build_object('id', u.id, 'full_name', u.full_name, 'phone', u.phone, 'email', u.email) AS customer,
         to_jsonb(rt) AS room_type,
         CASE WHEN r.id IS NULL THEN NULL ELSE to_jsonb(r) END AS room,
         COALESCE(i.payment_status, 'UNPAID') AS invoice_status,
         i.id AS invoice_id
  FROM bookings b
  JOIN users u       ON u.id = b.customer_id
  JOIN room_types rt ON rt.id = b.room_type_id
  LEFT JOIN rooms r    ON r.id = b.room_id
  LEFT JOIN invoices i ON i.booking_id = b.id
`;

async function findBookingDetail(client, bookingId) {
  const { rows } = await client.query(`${BOOKING_DETAIL_SQL} WHERE b.id = $1`, [bookingId]);
  return rows[0] || null;
}

/** Khoa (FOR UPDATE) 1 don dat phong trong transaction; khach hang chi thay don cua minh */
async function lockBooking(client, bookingId, user) {
  const { rows } = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
  const booking = rows[0];
  // Khach xem don cua nguoi khac -> bao "khong tim thay" de khong lo thong tin don ton tai
  if (!booking || (!isStaff(user) && booking.customer_id !== user.id)) {
    throw new AppError(404, 'Không tìm thấy đơn đặt phòng');
  }
  return booking;
}

function parseBookingId(req) {
  const id = toPositiveInt(req.params.id);
  if (!id) throw new AppError(400, 'Mã đơn đặt phòng không hợp lệ');
  return id;
}

/** Khach le tai quay: tim CUSTOMER theo SDT, chua co thi tao tai khoan khong dang nhap duoc */
async function findOrCreateWalkInCustomer(client, fullName, phone) {
  const found = await client.query(
    `SELECT id FROM users WHERE phone = $1 AND role = 'CUSTOMER' ORDER BY id LIMIT 1`,
    [phone]
  );
  if (found.rowCount > 0) return found.rows[0].id;

  const created = await client.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, status)
     VALUES ($1, $2, $3, '!walk-in', 'CUSTOMER', 'ACTIVE')
     RETURNING id`,
    [fullName, `walkin.${phone}.${Date.now()}@guest.local`, phone]
  );
  return created.rows[0].id;
}

/* ------------------------------ API ------------------------------ */

/**
 * GET /api/availability?check_in=YYYY-MM-DD&check_out=YYYY-MM-DD&guests=2  (cong khai)
 * Tim loai phong con trong trong khoang ngay & du suc chua.
 */
async function searchAvailability(req, res) {
  const checkIn = req.query.check_in;
  const checkOut = req.query.check_out;
  validateStay(checkIn, checkOut);

  let guests = null;
  if (req.query.guests !== undefined && req.query.guests !== '') {
    guests = toPositiveInt(req.query.guests);
    if (!guests) throw new AppError(400, 'Số khách phải là số nguyên dương');
  }

  const today = await getToday(db);
  if (checkIn < today) throw new AppError(400, 'Ngày nhận phòng không được ở trong quá khứ');

  const nights = calcNights(checkIn, checkOut);
  const types = await getAvailability(db, { checkIn, checkOut, minCapacity: guests });

  res.json({
    check_in: checkIn,
    check_out: checkOut,
    nights,
    guests,
    room_types: types.map((t) => ({ ...t, total_price: t.base_price * nights })),
  });
}

/**
 * GET /api/bookings?status=CONFIRMED
 * - CUSTOMER: chi thay don cua minh (lich su dat phong)
 * - RECEPTIONIST / ADMIN: thay tat ca
 */
async function listBookings(req, res) {
  const { status } = req.query;
  const conditions = [];
  const params = [];

  if (status && status !== 'ALL') {
    if (!BOOKING_STATUSES.includes(status)) throw new AppError(400, 'Trạng thái lọc không hợp lệ');
    params.push(status);
    conditions.push(`b.status = $${params.length}`);
  }
  if (!isStaff(req.user)) {
    params.push(req.user.id);
    conditions.push(`b.customer_id = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(`${BOOKING_DETAIL_SQL} ${where} ORDER BY b.id DESC`, params);
  res.json(rows);
}

/** GET /api/bookings/:id */
async function getBooking(req, res) {
  const id = parseBookingId(req);
  const booking = await findBookingDetail(db, id);
  if (!booking || (!isStaff(req.user) && booking.customer_id !== req.user.id)) {
    throw new AppError(404, 'Không tìm thấy đơn đặt phòng');
  }
  res.json(booking);
}

/**
 * POST /api/bookings
 * - CUSTOMER dat online:  { room_type_id, check_in_date, check_out_date, guest_count } -> PENDING
 * - Le tan dat tai quay:  them { customer_name, phone }                                -> CONFIRMED
 *
 * CHONG TRUNG LICH + CHONG 2 NGUOI DAT CUNG LUC (race condition):
 *   Trong transaction, khoa dong room_types (SELECT ... FOR UPDATE) truoc khi dem phong trong.
 *   Request thu 2 cung loai phong phai CHO request thu 1 COMMIT xong moi dem duoc,
 *   nen no thay ngay don vua tao -> khong the ban 1 phong cuoi cho 2 nguoi.
 */
async function createBooking(req, res) {
  const body = req.body || {};
  const roomTypeId = toPositiveInt(body.room_type_id);
  const guests = toPositiveInt(body.guest_count);
  const checkIn = body.check_in_date;
  const checkOut = body.check_out_date;
  const staff = isStaff(req.user);

  if (!roomTypeId || !guests || !checkIn || !checkOut) {
    throw new AppError(400, 'Vui lòng nhập đầy đủ thông tin đặt phòng');
  }
  validateStay(checkIn, checkOut);

  let walkInName = null;
  let walkInPhone = null;
  if (staff) {
    walkInName = String(body.customer_name || '').trim();
    walkInPhone = String(body.phone || '').trim();
    if (!walkInName || !walkInPhone) throw new AppError(400, 'Vui lòng nhập họ tên và số điện thoại khách');
    if (!PHONE_REGEX.test(walkInPhone)) {
      throw new AppError(400, 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0');
    }
  }

  const bookingId = await db.withTransaction(async (client) => {
    const today = await getToday(client);
    if (checkIn < today) throw new AppError(400, 'Ngày nhận phòng không được ở trong quá khứ');

    const typeResult = await client.query('SELECT * FROM room_types WHERE id = $1 FOR UPDATE', [roomTypeId]);
    const roomType = typeResult.rows[0];
    if (!roomType) throw new AppError(404, 'Loại phòng không tồn tại');
    if (guests > roomType.capacity) {
      throw new AppError(
        400,
        `Số khách vượt quá sức chứa tối đa (${roomType.capacity} người) của phòng ${roomType.name}`
      );
    }

    const [availability] = await getAvailability(client, { checkIn, checkOut, roomTypeId });
    if (!availability || availability.available_count < 1) {
      throw new AppError(
        409,
        `Loại phòng ${roomType.name} đã hết phòng trong khoảng ${viDate(checkIn)} - ${viDate(checkOut)}`
      );
    }

    const customerId = staff
      ? await findOrCreateWalkInCustomer(client, walkInName, walkInPhone)
      : req.user.id;
    const status = staff ? 'CONFIRMED' : 'PENDING';

    const inserted = await client.query(
      `INSERT INTO bookings (customer_id, room_type_id, check_in_date, check_out_date, guest_count, status)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [customerId, roomTypeId, checkIn, checkOut, guests, status]
    );
    return inserted.rows[0].id;
  });

  res.status(201).json(await findBookingDetail(db, bookingId));
}

/** POST /api/bookings/:id/confirm  (Le tan/Admin): PENDING -> CONFIRMED */
async function confirmBooking(req, res) {
  const id = parseBookingId(req);
  await db.withTransaction(async (client) => {
    const booking = await lockBooking(client, id, req.user);
    if (booking.status !== 'PENDING') {
      throw new AppError(409, 'Chỉ có thể xác nhận đơn đang ở trạng thái Chờ xác nhận (PENDING)');
    }
    await client.query(`UPDATE bookings SET status = 'CONFIRMED' WHERE id = $1`, [id]);
  });
  res.json(await findBookingDetail(db, id));
}

/**
 * POST /api/bookings/:id/cancel
 * - Khach: chi huy don cua minh, truoc ngay nhan phong
 * - Le tan/Admin: huy bat ky don PENDING/CONFIRMED (vd khach khong den)
 */
async function cancelBooking(req, res) {
  const id = parseBookingId(req);
  await db.withTransaction(async (client) => {
    const booking = await lockBooking(client, id, req.user);
    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new AppError(409, 'Chỉ có thể hủy đơn chưa nhận phòng (PENDING hoặc CONFIRMED)');
    }
    if (!isStaff(req.user)) {
      const today = await getToday(client);
      if (today >= booking.check_in_date) {
        throw new AppError(409, 'Chỉ được hủy đơn trước ngày nhận phòng, vui lòng liên hệ lễ tân');
      }
    }
    await client.query(`UPDATE bookings SET status = 'CANCELLED' WHERE id = $1`, [id]);
  });
  res.json(await findBookingDetail(db, id));
}

/**
 * POST /api/bookings/:id/check-in   Body: { room_id }
 * Gan phong cu the (dung loai, dang AVAILABLE) cho don CONFIRMED; phong -> OCCUPIED.
 * Khoa ca don va phong de 2 le tan khong gan cung 1 phong cho 2 don.
 */
async function checkIn(req, res) {
  const id = parseBookingId(req);
  const roomId = toPositiveInt(req.body && req.body.room_id);
  if (!roomId) throw new AppError(400, 'Vui lòng chọn phòng hợp lệ');

  await db.withTransaction(async (client) => {
    const booking = await lockBooking(client, id, req.user);
    if (booking.status !== 'CONFIRMED') {
      throw new AppError(409, 'Chỉ có thể check-in đơn ở trạng thái Đã xác nhận (CONFIRMED)');
    }

    const today = await getToday(client);
    if (today < booking.check_in_date) {
      throw new AppError(409, `Chưa đến ngày nhận phòng (${viDate(booking.check_in_date)})`);
    }
    if (today >= booking.check_out_date) {
      throw new AppError(409, 'Đơn đã quá ngày trả phòng, không thể check-in');
    }

    const roomResult = await client.query('SELECT * FROM rooms WHERE id = $1 FOR UPDATE', [roomId]);
    const room = roomResult.rows[0];
    if (!room) throw new AppError(400, 'Vui lòng chọn phòng hợp lệ');
    if (room.room_type_id !== booking.room_type_id) {
      throw new AppError(409, 'Phòng được chọn không đúng loại phòng khách đã đặt');
    }
    if (room.status !== 'AVAILABLE') {
      throw new AppError(409, `Phòng ${room.room_number} hiện không trống`);
    }

    await client.query(`UPDATE bookings SET room_id = $1, status = 'CHECKED_IN' WHERE id = $2`, [roomId, id]);
    await client.query(`UPDATE rooms SET status = 'OCCUPIED' WHERE id = $1`, [roomId]);
  });

  res.json(await findBookingDetail(db, id));
}

/**
 * POST /api/bookings/:id/check-out
 * Yeu cau hoa don da PAID (API hoa don cua Duong); don -> CHECKED_OUT, phong -> CLEANING
 * de nhan vien don phong thay trong danh sach cho don.
 */
async function checkOut(req, res) {
  const id = parseBookingId(req);

  await db.withTransaction(async (client) => {
    const booking = await lockBooking(client, id, req.user);
    if (booking.status !== 'CHECKED_IN') {
      throw new AppError(409, 'Chỉ có thể check-out đơn đang ở trạng thái Đã nhận phòng (CHECKED_IN)');
    }

    const invoice = await client.query('SELECT payment_status FROM invoices WHERE booking_id = $1', [id]);
    if (invoice.rowCount === 0 || invoice.rows[0].payment_status !== 'PAID') {
      throw new AppError(
        409,
        'Chưa thanh toán hóa đơn! Vui lòng mở hóa đơn và xác nhận thanh toán trước khi check-out.'
      );
    }

    await client.query(`UPDATE bookings SET status = 'CHECKED_OUT' WHERE id = $1`, [id]);
    if (booking.room_id) {
      await client.query(`UPDATE rooms SET status = 'CLEANING' WHERE id = $1`, [booking.room_id]);
    }
  });

  res.json(await findBookingDetail(db, id));
}

module.exports = {
  searchAvailability,
  listBookings,
  getBooking,
  createBooking,
  confirmBooking,
  cancelBooking,
  checkIn,
  checkOut,
};
