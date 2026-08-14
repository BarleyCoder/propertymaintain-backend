const mongoose = require('mongoose');

const completionEvidenceSchema = new mongoose.Schema({
    url: { type: String, trim: true, required: true },
    publicId: { type: String, trim: true },
    resourceType: { type: String, enum: ['image', 'video'], default: 'image' },
    originalName: { type: String, trim: true },
    uploadedAt: { type: Date, default: Date.now }
}, { _id: true });

const workOrderSchema = new mongoose.Schema({
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRequest', required: true },
    technicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scheduledDate: { type: Date },
    status: { type: String, enum: ['assigned', 'in_progress', 'completed', 'unable_to_complete', 'cancelled'], default: 'assigned' },
    notes: { type: String, trim: true },
    completedAt: { type: Date },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    completionNotes: { type: String, trim: true, default: '' },
    proofImageUrl: { type: String, trim: true, default: '' },
    completionEvidence: [completionEvidenceSchema],
    unableToCompleteAt: { type: Date },
    unableToCompleteReason: { type: String, trim: true, default: '' },
    unableToCompleteNotes: { type: String, trim: true, default: '' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('WorkOrder', workOrderSchema);
