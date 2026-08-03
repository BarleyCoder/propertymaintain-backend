const express = require('express');
const router = express.Router();
const {
      addProperty,
      getLandlordProperties,
      getProperty,
      assignTenant,
      updateProperty,
} = require('../controllers/propertyController');
const { verifyToken } = require('../middleware/authMiddleware');

// Middleware to verify JWT token for all property routes
router.use(verifyToken);

// Property API Endpoints
router.post('/', addProperty);
router.get('/', getLandlordProperties);
router.get('/:id', getProperty);
router.put('/:id/assign', assignTenant);
router.put('/:id', updateProperty);

module.exports = router;