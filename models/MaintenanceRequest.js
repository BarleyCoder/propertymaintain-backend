const mongoose = require('mongoose');

const maintenanceImageSchema = new mongoose.Schema({
    url: { type: String, trim: true, required: true },
    publicId: { type: String, trim: true },
    originalName: { type: String, trim: true },
    uploadedAt: { type: Date, default: Date.now }
}, { _id: true });

const maintenanceRequestSchema = new mongoose.Schema({
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    category: { type: String, required: true, enum: ['plumbing', 'electrical', 'carpentry', 'roofing', 'painting', 'other'] },
    description: { type: String, required: true, trim: true },
    priority: { type: String, required: true, enum: ['low', 'medium', 'high', 'emergency', 'urgent'] },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'in_progress', 'completed'], default: 'pending' },
    images: [maintenanceImageSchema],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('MaintenanceRequest', maintenanceRequestSchema);
