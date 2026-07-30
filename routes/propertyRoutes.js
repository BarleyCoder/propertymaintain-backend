const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { addProperty, getLandlordProperties, getProperty, assignTenant, updateProperty } = require('../controllers/propertyController');

// Add a property (landlord only)
router.post('/', verifyToken, addProperty);

// Get all properties for a landlord
router.get('/', verifyToken, getLandlordProperties);

// Get a single property
router.get('/:id', verifyToken, getProperty);

// Assign tenant to property
router.put('/:id/assign-tenant', verifyToken, assignTenant);

// Update property
router.put('/:id', verifyToken, updateProperty);

module.exports = router;