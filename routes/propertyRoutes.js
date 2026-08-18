const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const {
    addProperty,
    getLandlordProperties,
    getProperty,
    assignTenant,
    createJoinRequest,
    getTenantJoinRequests,
    getLandlordJoinRequests,
    updateJoinRequestStatus,
    updateProperty,
    getTenantAccessibleProperties,
    getLandlordApprovedTenants,
    updateLandlordTenant
} = require('../controllers/propertyController');

router.post('/', verifyToken, addProperty);
router.get('/', verifyToken, getLandlordProperties);
router.get('/tenant/access', verifyToken, getTenantAccessibleProperties);
router.get('/approved-tenants/list', verifyToken, getLandlordApprovedTenants);
router.get('/:id', verifyToken, getProperty);
router.put('/:id/assign-tenant', verifyToken, assignTenant);
router.post('/join', verifyToken, createJoinRequest);
router.get('/join/tenant', verifyToken, getTenantJoinRequests);
router.get('/join/landlord', verifyToken, getLandlordJoinRequests);
router.put('/join/:id/status', verifyToken, updateJoinRequestStatus);
router.put('/:propertyId/tenants/:tenantId', verifyToken, updateLandlordTenant);
router.put('/:id', verifyToken, updateProperty);

module.exports = router;
