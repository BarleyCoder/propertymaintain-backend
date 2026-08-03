const express = require('express');
const router = express.Router();
const {
  submitRequest,
  getTenantRequests,
  getLandlordRequests,
  getRequest,
  updateRequestStatus,
  assignTechnician, // <--- Imported from maintenanceController
} = require('../controllers/maintenanceController');

const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.post('/', submitRequest);
router.get('/tenant', getTenantRequests);
router.get('/landlord', getLandlordRequests);
router.get('/:id', getRequest);
router.put('/:id/status', updateRequestStatus);
router.put('/:id/assign-technician', assignTechnician); // <--- Route endpoint

module.exports = router;