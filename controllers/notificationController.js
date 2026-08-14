const Notification = require('../models/Notification');

const getNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });
        res.status(200).json({ notifications });
    } catch (err) {
        console.error('Get notifications error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        await Notification.findByIdAndUpdate(id, { isRead: true });
        res.status(200).json({ message: 'Notification marked as read' });
    } catch (err) {
        console.error('Mark notification as read error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const markAllAsRead = async (req, res) => {
    try {
        const userId = req.user.id;
        await Notification.updateMany({ userId }, { isRead: true });
        res.status(200).json({ message: 'All notifications marked as read' });
    } catch (err) {
        console.error('Mark all notifications error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;
        await Notification.findByIdAndDelete(id);
        res.status(200).json({ message: 'Notification deleted successfully' });
    } catch (err) {
        console.error('Delete notification error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

module.exports = { getNotifications, markAsRead, markAllAsRead, deleteNotification };
