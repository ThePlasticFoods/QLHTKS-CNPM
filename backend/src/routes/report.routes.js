const { Router } = require('express');
const ctrl = require('../controllers/report.controller');
const { verifyToken, requireRole, ROLES } = require('../middleware/auth');

const router = Router();

router.use(verifyToken, requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST));

router.get('/revenue', ctrl.getRevenueReport);
router.get('/occupancy', ctrl.getOccupancyReport);
router.get('/services', ctrl.getServicesReport);

module.exports = router;
