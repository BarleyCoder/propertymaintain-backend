const db = require('../config/db');

// CREATE NOTIFICATION (internal function used by other controllers)
const createNotification = (user_id, message) => {
      const sql = 'INSERT INTO notifications (user_id, message) VALUES (?, ?)';
      db.query(sql, [user_id, message], (err) => {
            if (err) console.log('Error creating notification:', err.message);
      });
};

// GET ALL NOTIFICATIONS FOR A USER
const getNotifications = (req, res) => {
      const user_id = req.user.id;

    const sql = 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC';
      db.query(sql, [user_id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching notifications' });
            res.status(200).json({ notifications: results });
      });
};

// MARK NOTIFICATION AS READ
const markAsRead = (req, res) => {
      const { id } = req.params;

      const sql = 'UPDATE notifications SET is_read = 1 WHERE id = ?';
      db.query(sql, [id], (err) => {
            if (err) return res.status(500).json({ message: 'Error marking notification as read' });
            res.status(200).json({ message: 'Notification marked as read' });
      });
};

// MARK ALL NOTIFICATIONS AS READ
const markAllAsRead = (req, res) => {
      const user_id = req.user.id;

      const sql = 'UPDATE notifications SET is_read = 1 WHERE user_id = ?';
      db.query(sql, [user_id], (err) => {
            if (err) return res.status(500).json({ message: 'Error marking notifications as read' });
            res.status(200).json({ message: 'All notifications marked as read' });
      });
};

// DELETE NOTIFICATION
const deleteNotification = (req, res) => {
      const { id } = req.params;

      const sql = 'DELETE FROM notifications WHERE id = ?';
      db.query(sql, [id], (err) => {
            if (err) return res.status(500).json({ message: 'Error deleting notification' });
            res.status(200).json({ message: 'Notification deleted successfully' });
      });
};

module.exports = { createNotification, getNotifications, markAsRead, markAllAsRead, deleteNotification };