const { Router } = require('express');
const ctrl = require('../controllers/serviceUsage.controller');
const { verifyToken, requireRole, ROLES } = require('../middleware/auth');

const router = Router();

router.use(verifyToken);

router.get('/', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN, ROLES.CUSTOMER), ctrl.listServiceUsages);
router.post('/', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN), ctrl.createServiceUsage);
router.delete('/:id', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN), ctrl.deleteServiceUsage);

module.exports = router;