const express = require('express');
const router = express.Router();
const {
      getUserNotifications,
      markAsRead,
} = require('../controllers/notificationController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.get('/', getUserNotifications);
router.put('/:id/read', markAsRead);

module.exports = router;