const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('../models/User');
const connectDB = require('../config/db');

dotenv.config();

const createAdmin = async () => {
    try {
        const adminName = process.env.ADMIN_NAME || 'Platform Administrator';
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;

        if (!adminEmail || !adminPassword) {
            console.error('Missing ADMIN_EMAIL or ADMIN_PASSWORD in environment variables.');
            process.exit(1);
        }

        await connectDB();

        const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase().trim() });
        if (existingAdmin) {
            console.log(`Admin account already exists for ${adminEmail}.`);
            process.exit(0);
        }

        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        const user = await User.create({
            full_name: adminName,
            email: adminEmail.toLowerCase().trim(),
            password: hashedPassword,
            phone_number: '',
            role: 'admin',
            isEmailVerified: true,
            authProvider: 'local'
        });

        console.log(`Admin account created successfully: ${user.email}`);
        process.exit(0);
    } catch (error) {
        console.error('Failed to create admin account:', error.message);
        process.exit(1);
    }
};

createAdmin();
