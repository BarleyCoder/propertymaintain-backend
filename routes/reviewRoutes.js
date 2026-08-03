const express = require('express');
const router = express.Router();
const {
      createReview,
      getLandlordReviews,
      getReview,
} = require('../controllers/reviewController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

// Tenant creates review
router.post('/', createReview);

// Landlord gets all reviews for their work orders
router.get('/landlord', getLandlordReviews);

// Get specific review detail
router.get('/:id', getReview);

module.exports = router;