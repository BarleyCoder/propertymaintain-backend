const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
      {
            fullName: {
                  type: String,
                  required: [true, 'Full name is required'],
                  trim: true,
            },
            email: {
                  type: String,
                  required: [true, 'Email is required'],
                  unique: true,
                  lowercase: true,
                  trim: true,
                  match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email address'],
            },
            password: {
                  type: String,
                  required: [true, 'Password is required'],
            },
            phone: {
                  type: String,
                  trim: true,
                  default: '',
            },
            role: {
                  type: String,
                  enum: ['Tenant', 'Landlord', 'Technician', 'Admin'],
                  default: 'Tenant',
            },
            propertyAddress: {
                  type: String,
                  trim: true,
                  default: '',
            },
      },
      { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);