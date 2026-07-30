const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { submitRequest, getTenantRequests, getLandlordRequests, getRequest, updateRequestStatus } = require('../controllers/maintenanceController');

// Submit a maintenance request (tenant)
router.post('/', verifyToken, submitRequest);

// Get all requests for a tenant
router.get('/tenant', verifyToken, getTenantRequests);

// Get all requests for a landlord
router.get('/landlord', verifyToken, getLandlordRequests);

// Get a single request
router.get('/:id', verifyToken, getRequest);

// Update request status (landlord approves or rejects)
router.put('/:id/status', verifyToken, updateRequestStatus);

module.exports = router;