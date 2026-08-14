const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/authMiddleware');
const {
    getDashboardStats,
    getUsers,
    getTechnicians,
    getProperties,
    getMaintenanceRequests,
    getWorkOrders,
    getRecentActivity
} = require('../controllers/adminController');

router.use(verifyToken, requireAdmin);

router.get('/stats', getDashboardStats);
router.get('/users', getUsers);
router.get('/technicians', getTechnicians);
router.get('/properties', getProperties);
router.get('/maintenance', getMaintenanceRequests);
router.get('/work-orders', getWorkOrders);
router.get('/workorders', getWorkOrders);
router.get('/activity', getRecentActivity);

module.exports = router;
