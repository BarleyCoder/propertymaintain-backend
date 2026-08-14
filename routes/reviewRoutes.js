const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { createReview, getLandlordReviews, getReview } = require('../controllers/reviewController');

router.post('/', verifyToken, createReview);
router.get('/landlord', verifyToken, getLandlordReviews);
router.get('/:id', verifyToken, getReview);

module.exports = router;
