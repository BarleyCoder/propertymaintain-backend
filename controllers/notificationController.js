const Notification = require('../models/Notification');

// 1. CREATE NOTIFICATION (Internal helper function used by other controllers)
const createNotification = async (user_id, message) => {
      try {
            const notification = await Notification.create({
                  user: user_id,
                  message,
            });
            return notification;
      } catch (err) {
            console.error('Error creating notification:', err.message);
      }
};

// 2. GET ALL NOTIFICATIONS FOR A USER
const getNotifications = async (req, res) => {
      try {
            const user_id = req.user.id || req.user._id;

            const notifications = await Notification.find({ user: user_id }).sort({ createdAt: -1 });

            res.status(200).json({ notifications });
      } catch (err) {
            console.error('Get Notifications Error:', err.message);
            res.status(500).json({ message: 'Error fetching notifications', error: err.message });
      }
};

// 3. MARK SINGLE NOTIFICATION AS READ
const markAsRead = async (req, res) => {
      try {
            const { id } = req.params;

            const notification = await Notification.findByIdAndUpdate(
                  id,
                  { isRead: true },
                  { new: true }
            );

            if (!notification) {
                  return res.status(404).json({ message: 'Notification not found' });
            }

            res.status(200).json({ message: 'Notification marked as read', notification });
      } catch (err) {
            console.error('Mark As Read Error:', err.message);
            res.status(500).json({ message: 'Error marking notification as read', error: err.message });
      }
};

// 4. MARK ALL NOTIFICATIONS AS READ FOR LOGGED-IN USER
const markAllAsRead = async (req, res) => {
      try {
            const user_id = req.user.id || req.user._id;

            await Notification.updateMany(
                  { user: user_id, isRead: false },
                  { $set: { isRead: true } }
            );

            res.status(200).json({ message: 'All notifications marked as read' });
      } catch (err) {
            console.error('Mark All As Read Error:', err.message);
            res.status(500).json({ message: 'Error marking notifications as read', error: err.message });
      }
};

// 5. DELETE NOTIFICATION
const deleteNotification = async (req, res) => {
      try {
            const { id } = req.params;

            const notification = await Notification.findByIdAndDelete(id);

            if (!notification) {
                  return res.status(404).json({ message: 'Notification not found' });
            }

            res.status(200).json({ message: 'Notification deleted successfully' });
      } catch (err) {
            console.error('Delete Notification Error:', err.message);
            res.status(500).json({ message: 'Error deleting notification', error: err.message });
      }
};

module.exports = {
      createNotification,
      getUserNotifications: getNotifications, // Alias so both names work!
      getNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotification,
};