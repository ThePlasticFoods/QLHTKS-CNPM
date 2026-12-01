const { Router } = require('express');
const booking = require('../controllers/booking.controller');
const { verifyToken, requireRole, ROLES } = require('../middleware/auth');

const { CUSTOMER, RECEPTIONIST, ADMIN } = ROLES;
const router = Router();

// Moi API don dat phong deu can dang nhap; nhan vien don phong khong dung den don dat phong
router.use(verifyToken);

router.get('/', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.listBookings);
router.post('/', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.createBooking);
router.get('/:id', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.getBooking);

router.post('/:id/cancel', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.cancelBooking);
router.post('/:id/confirm', requireRole(RECEPTIONIST, ADMIN), booking.confirmBooking);
router.post('/:id/check-in', requireRole(RECEPTIONIST, ADMIN), booking.checkIn);
router.post('/:id/check-out', requireRole(RECEPTIONIST, ADMIN), booking.checkOut);

// Duong gan them vao day: POST /:id/services, GET /:id/invoice (dat route moi TRUOC module.exports)

module.exports = router;
