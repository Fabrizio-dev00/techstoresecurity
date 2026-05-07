const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.post('/register', authController.register);
router.post('/login', authController.login);

// MFA setup can be done after initial login
router.post('/mfa/setup', verifyToken, authController.setupMFA);

// MFA verification can be done by providing the temp token or normal token
router.post('/mfa/verify', verifyToken, authController.verifyMFA);

module.exports = router;
