const { Router } = require('express');
const auth = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth');

const router = Router();

router.post('/register', auth.register);
router.post('/login', auth.login);
router.get('/me', verifyToken, auth.me);

module.exports = router;
