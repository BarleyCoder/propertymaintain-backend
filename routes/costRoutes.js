const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { getLandlordCosts, getLandlordCostSummary, addCost } = require('../controllers/costController');

router.use(verifyToken);
router.get('/', getLandlordCosts);
router.get('/summary', getLandlordCostSummary);
router.post('/', addCost);

module.exports = router;
