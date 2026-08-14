const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
    updateProfile,
    submitForVerification,
    getProfile,
    getPendingTechnicianProfiles,
    getAllTechnicianProfiles,
    verifyTechnician,
    rejectTechnician,
    getAvailableTechniciansForRequest,
    getTechnicianHistoryForLandlord,
    uploadProfilePhoto,
    uploadQualificationDocument
} = require('../controllers/technicianController');

router.put('/profile', verifyToken, updateProfile);
router.post('/profile/upload-photo', verifyToken, upload.single('photo'), uploadProfilePhoto);
router.post('/profile/upload-qualification', verifyToken, upload.single('document'), uploadQualificationDocument);
router.post('/profile/submit-verification', verifyToken, submitForVerification);
router.get('/profile', verifyToken, getProfile);
router.get('/available/:requestId', verifyToken, getAvailableTechniciansForRequest);
router.get('/landlord/technician-history', verifyToken, getTechnicianHistoryForLandlord);
router.get('/admin/pending', verifyToken, requireAdmin, getPendingTechnicianProfiles);
router.get('/admin/all', verifyToken, requireAdmin, getAllTechnicianProfiles);
router.put('/admin/:technicianId/verify', verifyToken, requireAdmin, verifyTechnician);
router.put('/admin/:technicianId/reject', verifyToken, requireAdmin, rejectTechnician);

module.exports = router;
