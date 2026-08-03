const mongoose = require('mongoose');

const maintenanceRequestSchema = new mongoose.Schema(
      {
            title: {
                  type: String,
                  required: [true, 'Request title is required'],
                  trim: true,
            },
            description: {
                  type: String,
                  required: [true, 'Description is required'],
            },
            category: {
                  type: String,
                  enum: ['Plumbing', 'Electrical', 'Carpentry', 'Appliance', 'General'],
                  required: true,
            },
            priority: {
                  type: String,
                  enum: ['Low', 'Medium', 'High', 'Emergency'],
                  default: 'Medium',
            },
            status: {
                  type: String,
                  enum: ['Pending', 'Work Order Created', 'In Progress', 'Completed', 'Cancelled'],
                  default: 'Pending',
            },
            tenant: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'User',
                  required: true,
            },
            unitOrAddress: {
                  type: String,
                  required: true,
            },
            technician: {
                  name: String,
                  phone: String,
                  notes: String,
                  assignedAt: Date,
            },
      },
      { timestamps: true }
);

module.exports = mongoose.model('MaintenanceRequest', maintenanceRequestSchema);