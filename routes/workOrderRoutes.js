const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
    createWorkOrder,
    getLandlordWorkOrders,
    getTechnicianWorkOrders,
    getWorkOrder,
    startWorkOrder,
    completeWorkOrder,
    updateWorkOrderStatus,
    getAvailableTechniciansForRequest,
    unableToCompleteWorkOrder,
    uploadCompletionEvidence
} = require('../controllers/workOrderController');

router.use(verifyToken);
router.post('/', createWorkOrder);
router.get('/landlord', getLandlordWorkOrders);
router.get('/technician', getTechnicianWorkOrders);
router.get('/available/:requestId', getAvailableTechniciansForRequest);
router.post('/:id/upload-evidence', upload.single('evidence'), uploadCompletionEvidence);
router.get('/:id', getWorkOrder);
router.patch('/:id/start', startWorkOrder);
router.patch('/:id/complete', completeWorkOrder);
router.patch('/:id/unable-to-complete', unableToCompleteWorkOrder);
router.put('/:id/status', updateWorkOrderStatus);

module.exports = router;
