const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { register, login, verifyEmail, resendVerification, getCurrentUser, googleAuth } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.get('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);
router.get('/me', verifyToken, getCurrentUser);
router.post('/google', googleAuth);

module.exports = router;
