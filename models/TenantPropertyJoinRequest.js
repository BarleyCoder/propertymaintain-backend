const mongoose = require('mongoose');

const tenantPropertyJoinRequestSchema = new mongoose.Schema({
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    propertyCode: { type: String, required: true, trim: true, uppercase: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    respondedAt: { type: Date },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TenantPropertyJoinRequest', tenantPropertyJoinRequestSchema);
