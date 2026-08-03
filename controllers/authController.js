const User = require('../models/user');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Helper function to generate JWT
const generateToken = (id, role) => {
      return jwt.sign({ id, role }, process.env.JWT_SECRET, {
            expiresIn: '30d'
      });
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
      try {
            const { fullName, email, password, phone, role, propertyAddress } = req.body;

            // 1. Validation check
            if (!fullName || !email || !password) {
                  return res.status(400).json({ message: 'Please enter all required fields' });
            }

            // 2. Check if user already exists
            const userExists = await User.findOne({ email });
            if (userExists) {
                  return res.status(400).json({ message: 'User already exists' });
            }

            // 3. Hash password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            // 4. Create user in MongoDB
            const user = await User.create({
                  fullName,
                  email,
                  password: hashedPassword,
                  phone,
                  role: role || 'Tenant',
                  propertyAddress
            });

            // 5. Respond with user info and token
            if (user) {
                  res.status(201).json({
                        _id: user.id,
                        fullName: user.fullName,
                        email: user.email,
                        role: user.role,
                        phone: user.phone,
                        propertyAddress: user.propertyAddress,
                        token: generateToken(user._id, user.role)
                  });
            } else {
                  res.status(400).json({ message: 'Invalid user data' });
            }
      } catch (error) {
            console.error('Register Error:', error.message);
            res.status(500).json({ message: 'Server Error', error: error.message });
      }
};

// @desc    Authenticate user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
      try {
            const { email, password } = req.body;

            if (!email || !password) {
                  return res.status(400).json({ message: 'Please provide email and password' });
            }

            const user = await User.findOne({ email });

            if (user && (await bcrypt.compare(password, user.password))) {
                  res.json({
                        _id: user.id,
                        fullName: user.fullName,
                        email: user.email,
                        role: user.role,
                        phone: user.phone,
                        propertyAddress: user.propertyAddress,
                        token: generateToken(user._id, user.role)
                  });
            } else {
                  res.status(401).json({ message: 'Invalid email or password' });
            }
      } catch (error) {
            console.error('Login Error:', error.message);
            res.status(500).json({ message: 'Server Error', error: error.message });
      }
};
// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
exports.getProfile = async (req, res) => {
      try {
            const user = await User.findById(req.user.id).select('-password');
            if (!user) {
                  return res.status(404).json({ message: 'User not found' });
            }
            res.status(200).json(user);
      } catch (error) {
            console.error('Get Profile Error:', error.message);
            res.status(500).json({ message: 'Server Error', error: error.message });
      }
};