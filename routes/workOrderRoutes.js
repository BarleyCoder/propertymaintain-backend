const express = require('express');
const router = express.Router();
const {
      createWorkOrder,
      getLandlordWorkOrders,
      getTechnicianWorkOrders,
      getWorkOrder,
      updateWorkOrderStatus,
} = require('../controllers/workOrderController');
const { verifyToken } = require('../middleware/authMiddleware'); // Adjust path to your auth middleware

// All routes require authentication
router.use(verifyToken);

// Landlord creates work order
router.post('/', createWorkOrder);

// Fetch work orders by role
router.get('/landlord', getLandlordWorkOrders);
router.get('/technician', getTechnicianWorkOrders);

// Fetch single work order & update status
router.get('/:id', getWorkOrder);
router.put('/:id/status', updateWorkOrderStatus);

module.exports = router;