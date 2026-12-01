const { Router } = require('express');
const { verifyToken, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/admin.controller');

const router = Router();

router.use(verifyToken, requireRole('ADMIN'));

router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);

module.exports = router;