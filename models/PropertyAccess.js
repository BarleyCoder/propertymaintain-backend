const mongoose = require('mongoose');

const propertyAccessSchema = new mongoose.Schema({
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    requestedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectedAt: { type: Date },
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

// Compound unique index: one tenant cannot request access to the same property twice
propertyAccessSchema.index({ tenantId: 1, propertyId: 1 }, { unique: true });

module.exports = mongoose.model('PropertyAccess', propertyAccessSchema);
