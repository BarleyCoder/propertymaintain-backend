const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    full_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: false },
    phone_number: { type: String, trim: true },
    role: { type: String, required: true, enum: ['tenant', 'landlord', 'technician', 'admin'] },
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    googleId: { type: String, trim: true, default: null },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, default: null },
    emailVerificationExpires: { type: Date, default: null },
    emailVerificationLastSentAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
