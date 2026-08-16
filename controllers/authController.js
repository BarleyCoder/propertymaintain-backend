const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const PropertyAccess = require('../models/PropertyAccess');
const { sendVerificationEmail, sendWelcomeEmail } = require('../utils/emailService');

const createVerificationToken = () => crypto.randomBytes(32).toString('hex');
const createJwt = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });
const googleClient = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null;

const allowedPublicRoles = ['tenant', 'landlord', 'technician'];

const register = async (req, res) => {
    try {
        const { full_name, email, password, phone_number, role } = req.body;

        if (!full_name || !email || !password || !role) {
            return res.status(400).json({ message: 'Full name, email, password, and role are required' });
        }

        if (!allowedPublicRoles.includes(role)) {
            return res.status(403).json({ message: 'Public registration is only allowed for tenant, landlord, or technician roles.' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({ message: 'Email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const verificationToken = createVerificationToken();

        const user = await User.create({
            full_name: full_name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone_number: phone_number?.trim(),
            role,
            isEmailVerified: false,
            emailVerificationToken: verificationToken,
            emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            emailVerificationLastSentAt: new Date()
        });

        await sendVerificationEmail(user, verificationToken);

        res.status(201).json({
            message: 'Account created successfully. Please check your email to verify your account.',
            requiresEmailVerification: true
        });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.password) {
            return res.status(401).json({ message: 'Invalid password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid password' });
        }

        const token = createJwt(user);

        res.status(200).json({
            message: 'Login successful',
            requiresEmailVerification: !user.isEmailVerified,
            token,
            user: {
                id: user._id,
                full_name: user.full_name,
                email: user.email,
                phone_number: user.phone_number,
                role: user.role,
                isEmailVerified: user.isEmailVerified
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const verifyEmail = async (req, res) => {
    try {
        const { token } = req.query;

        if (!token) {
            return res.status(400).json({ message: 'Invalid or expired verification link.' });
        }

        const user = await User.findOne({
            emailVerificationToken: token,
            emailVerificationExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired verification link.' });
        }

        user.isEmailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationExpires = null;
        await user.save();

        await sendWelcomeEmail(user);

        res.status(200).json({ message: 'Email verified successfully. You can now sign in.' });
    } catch (err) {
        console.error('Verify email error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Email is required.' });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.isEmailVerified) {
            return res.status(200).json({ message: 'Email already verified.' });
        }

        const now = Date.now();
        if (user.emailVerificationLastSentAt && now - new Date(user.emailVerificationLastSentAt).getTime() < 60 * 1000) {
            return res.status(429).json({ message: 'Please wait a moment before requesting another verification email.' });
        }

        const verificationToken = createVerificationToken();
        user.emailVerificationToken = verificationToken;
        user.emailVerificationExpires = new Date(now + 24 * 60 * 60 * 1000);
        user.emailVerificationLastSentAt = new Date(now);
        await user.save();

        await sendVerificationEmail(user, verificationToken);

        res.status(200).json({ message: 'Verification email sent. Please check your inbox.' });
    } catch (err) {
        console.error('Resend verification error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password -emailVerificationToken -emailVerificationExpires');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json({
            user: {
                id: user._id,
                full_name: user.full_name,
                email: user.email,
                phone_number: user.phone_number,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
                authProvider: user.authProvider,
                googleId: user.googleId,
                createdAt: user.createdAt
            }
        });
    } catch (err) {
        console.error('Get current user error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password -emailVerificationToken -emailVerificationExpires');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const profile = {
            id: user._id,
            full_name: user.full_name,
            email: user.email,
            phone_number: user.phone_number || '',
            role: user.role,
            isEmailVerified: user.isEmailVerified,
            authProvider: user.authProvider,
            createdAt: user.createdAt
        };

        if (user.role === 'tenant') {
            const approvedAccess = await PropertyAccess.find({ tenantId: req.user.id, status: 'approved' })
                .populate('propertyId', 'name address city state country propertyCode landlordId')
                .sort({ requestedAt: -1 });

            const properties = approvedAccess
                .map((access) => access.propertyId)
                .filter(Boolean)
                .map((property) => ({
                    id: property._id,
                    name: property.name,
                    address: property.address,
                    city: property.city,
                    state: property.state,
                    country: property.country,
                    propertyCode: property.propertyCode,
                    landlordId: property.landlordId
                }));

            profile.properties = properties;
        }

        res.status(200).json({ profile });
    } catch (err) {
        console.error('Get profile error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'role')) {
            return res.status(403).json({ message: 'Role cannot be changed from the profile page.' });
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'email')) {
            return res.status(400).json({ message: 'Email address cannot be changed here.' });
        }

        const allowedFields = ['full_name', 'phone_number'];
        const allowedUpdates = {};

        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                const value = req.body[field];
                if (field === 'full_name') {
                    const trimmed = String(value || '').trim();
                    if (!trimmed) {
                        return res.status(400).json({ message: 'Full name is required.' });
                    }
                    allowedUpdates.full_name = trimmed;
                }

                if (field === 'phone_number') {
                    allowedUpdates.phone_number = value === null || value === undefined || String(value).trim() === '' ? '' : String(value).trim();
                }
            }
        }

        if (Object.keys(allowedUpdates).length === 0) {
            return res.status(400).json({ message: 'No valid profile fields were provided for update.' });
        }

        Object.assign(user, allowedUpdates);
        await user.save();

        res.status(200).json({
            message: 'Profile updated successfully.',
            profile: {
                id: user._id,
                full_name: user.full_name,
                email: user.email,
                phone_number: user.phone_number || '',
                role: user.role,
                isEmailVerified: user.isEmailVerified,
                authProvider: user.authProvider,
                createdAt: user.createdAt
            }
        });
    } catch (err) {
        console.error('Update profile error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const googleAuth = async (req, res) => {
    try {
        const { credential, role } = req.body;

        if (!credential) {
            return res.status(400).json({ message: 'Google authentication was cancelled.' });
        }

        if (!process.env.GOOGLE_CLIENT_ID) {
            return res.status(500).json({ message: 'Google authentication is not configured on the server.' });
        }

        if (!googleClient) {
            return res.status(500).json({ message: 'Google authentication is not configured on the server.' });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        if (!payload?.email) {
            return res.status(400).json({ message: 'Google account email is not available.' });
        }

        const email = payload.email.toLowerCase().trim();
        const fullName = payload.name || payload.given_name || email;
        const googleId = payload.sub;

        let user = await User.findOne({ googleId });
        if (!user) {
            user = await User.findOne({ email });
        }

        if (user) {
            user.full_name = user.full_name || fullName;
            user.email = email;
            user.isEmailVerified = true;
            user.authProvider = user.authProvider === 'google' ? 'google' : 'google';
            if (!user.googleId) {
                user.googleId = googleId;
            }
            if (!user.password) {
                user.password = undefined;
            }
            await user.save();

            const token = createJwt(user);
            return res.status(200).json({
                message: 'Google authentication successful.',
                token,
                user: {
                    id: user._id,
                    full_name: user.full_name,
                    email: user.email,
                    phone_number: user.phone_number,
                    role: user.role,
                    isEmailVerified: user.isEmailVerified
                }
            });
        }

        if (!role || !allowedPublicRoles.includes(role)) {
            return res.status(403).json({
                message: 'Please choose how you will use Property Maintenance.',
                requiresRoleSelection: true
            });
        }

        const newUser = await User.create({
            full_name: fullName,
            email,
            phone_number: '',
            role,
            authProvider: 'google',
            googleId,
            isEmailVerified: true
        });

        const token = createJwt(newUser);

        res.status(201).json({
            message: 'Google account created successfully.',
            token,
            user: {
                id: newUser._id,
                full_name: newUser.full_name,
                email: newUser.email,
                phone_number: newUser.phone_number,
                role: newUser.role,
                isEmailVerified: newUser.isEmailVerified
            }
        });
    } catch (err) {
        console.error('Google auth error:', err);
        res.status(401).json({ message: 'Google authentication failed. Please try again.' });
    }
};

module.exports = {
    register,
    login,
    verifyEmail,
    resendVerification,
    getCurrentUser,
    getProfile,
    updateProfile,
    googleAuth
};
