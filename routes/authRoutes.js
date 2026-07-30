const express = require('express');
const router = express.Router();
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const { register, login } = require('../controllers/authController');

// Register route
router.post('/register', register);

// Login route
router.post('/login', login);

// Get all users
router.get('/users', verifyToken, (req, res) => {
    db.query('SELECT id, full_name, email, phone_number, role FROM users', (err, results) => {
        if (err) return res.status(500).json({ message: 'Error fetching users' });
        res.status(200).json({ users: results });
    });
});

module.exports = router;