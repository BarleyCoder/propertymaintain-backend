const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { createReview, getLandlordReviews, getReview } = require('../controllers/reviewController');

// Create a review (tenant)
router.post('/', verifyToken, createReview);

// Get all reviews for a landlord
router.get('/landlord', verifyToken, getLandlordReviews);

// Get a single review
router.get('/:id', verifyToken, getReview);

module.exports = router;