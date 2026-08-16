const mongoose = require('mongoose');

const maintenanceCostSchema = new mongoose.Schema({
    landlordId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    maintenanceRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRequest', default: null },
    workOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkOrder', default: null },
    category: { type: String, required: true, trim: true },
    itemName: { type: String, required: true, trim: true },
    quantity: { type: String, trim: true, default: '' },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'completed' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('MaintenanceCost', maintenanceCostSchema);
