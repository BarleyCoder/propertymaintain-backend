const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
      {
            workOrder: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'WorkOrder', // Make sure your WorkOrder model exports as 'WorkOrder'
                  required: true,
                  unique: true, // Prevents duplicate reviews for the same work order
            },
            tenant: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'User',
                  required: true,
            },
            rating: {
                  type: Number,
                  required: [true, 'Rating is required'],
                  min: 1,
                  max: 5,
            },
            comment: {
                  type: String,
                  trim: true,
                  default: '',
            },
      },
      { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);