const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { getNotifications, markAsRead, markAllAsRead, deleteNotification } = require('../controllers/notificationController');

// Get all notifications for a user
router.get('/', verifyToken, getNotifications);

// Mark a notification as read
router.put('/:id/read', verifyToken, markAsRead);

// Mark all notifications as read
router.put('/read-all', verifyToken, markAllAsRead);

// Delete a notification
router.delete('/:id', verifyToken, deleteNotification);

module.exports = router;