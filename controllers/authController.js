const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// REGISTER
const register = (req, res) => {
      const { full_name, email, password, phone_number, role } = req.body;

      // Check if user already exists
      const checkUser = 'SELECT * FROM users WHERE email = ?';
      db.query(checkUser, [email], (err, results) => {
            if (err) {
                  console.error("Check user error:", err);
                  return res.status(500).json({
                        message: "Server error",
                        error: err.message
                  });
            }
            if (results.length > 0) return res.status(400).json({ message: 'Email already exists' });

            // Encrypt the password
            const hashedPassword = bcrypt.hashSync(password, 10);

            // Save user to database
            const insertUser = 'INSERT INTO users (full_name, email, password, phone_number, role) VALUES (?, ?, ?, ?, ?)';
            db.query(insertUser, [full_name, email, hashedPassword, phone_number, role], (err, result) => {
                  if (err) return res.status(500).json({ message: 'Error creating user' });
                  res.status(201).json({ message: 'User registered successfully' });
            });
      });
};

// LOGIN
const login = (req, res) => {
      const { email, password } = req.body;

      // Check if user exists
      const findUser = 'SELECT * FROM users WHERE email = ?';
      db.query(findUser, [email], (err, results) => {
            if (err) return res.status(500).json({ message: 'Server error' });
            if (results.length === 0) return res.status(404).json({ message: 'User not found' });

            const user = results[0];

            // Check if password matches
            const isMatch = bcrypt.compareSync(password, user.password);
            if (!isMatch) return res.status(401).json({ message: 'Invalid password' });

            // Generate JWT token
            const token = jwt.sign(
                  { id: user.id, role: user.role },
                  process.env.JWT_SECRET,
                  { expiresIn: '24h' }
            );

            res.status(200).json({
                  message: 'Login successful',
                  token,
                  user: {
                        id: user.id,
                        full_name: user.full_name,
                        email: user.email,
                        role: user.role
                  }
            });
      });
};

module.exports = { register, login };