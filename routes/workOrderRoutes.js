const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { createWorkOrder, getLandlordWorkOrders, getTechnicianWorkOrders, getWorkOrder, updateWorkOrderStatus } = require('../controllers/workOrderController');

// Create work order (landlord assigns technician)
router.post('/', verifyToken, createWorkOrder);

// Get all work orders for a landlord
router.get('/landlord', verifyToken, getLandlordWorkOrders);

// Get all work orders for a technician
router.get('/technician', verifyToken, getTechnicianWorkOrders);

// Get a single work order
router.get('/:id', verifyToken, getWorkOrder);

// Update work order status (technician updates progress)
router.put('/:id/status', verifyToken, updateWorkOrderStatus);

module.exports = router;