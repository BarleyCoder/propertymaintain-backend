const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
    submitRequest,
    getTenantRequests,
    getLandlordRequests,
    getRequest,
    updateRequestStatus,
    uploadRequestImage
} = require('../controllers/maintenanceController');

router.post('/', verifyToken, submitRequest);
router.post('/:id/upload-image', verifyToken, upload.single('image'), uploadRequestImage);
router.get('/tenant', verifyToken, getTenantRequests);
router.get('/landlord', verifyToken, getLandlordRequests);
router.get('/:id', verifyToken, getRequest);
router.put('/:id/status', verifyToken, updateRequestStatus);

module.exports = router;
