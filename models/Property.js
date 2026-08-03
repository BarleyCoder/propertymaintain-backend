const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
      {
            landlord: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'User',
                  required: true,
            },
            tenant: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'User',
                  default: null,
            },
            name: {
                  type: String,
                  required: [true, 'Property name is required'],
                  trim: true,
            },
            address: {
                  type: String,
                  required: [true, 'Address is required'],
                  trim: true,
            },
            state: {
                  type: String,
                  trim: true,
            },
            propertyType: {
                  type: String,
                  trim: true,
            },
            status: {
                  type: String,
                  enum: ['vacant', 'occupied', 'under maintenance'],
                  default: 'vacant',
            },
      },
      { timestamps: true }
);

module.exports = mongoose.model('Property', propertySchema);