const mongoose = require('mongoose');

const qualificationDocumentSchema = new mongoose.Schema({
    name: { type: String, trim: true, required: true },
    url: { type: String, trim: true, required: true },
    type: { type: String, trim: true, default: 'document' },
    uploadedAt: { type: Date, default: Date.now }
}, { _id: true });

const technicianProfileSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    primarySpecialization: { type: String, enum: ['plumbing', 'electrical', 'carpentry', 'roofing', 'painting', 'hvac', 'masonry', 'appliance_repair', 'other'], trim: true, lowercase: true },
    specializations: [{ type: String, enum: ['plumbing', 'electrical', 'carpentry', 'roofing', 'painting', 'hvac', 'masonry', 'appliance_repair', 'other'], trim: true, lowercase: true }],
    otherSpecializations: [{ type: String, trim: true }],
    yearsOfExperience: { type: Number, default: 0, min: 0 },
    certifications: [{ type: String, trim: true }],
    bio: { type: String, trim: true },
    serviceLocation: { type: String, trim: true, default: '' },
    serviceRadius: { type: Number, default: 0, min: 0 },
    preferredWorkingHours: { type: String, trim: true, default: '' },
    emergencyAfterHours: { type: Boolean, default: false },
    profilePhoto: { type: String, trim: true, default: '' },
    profilePhotoPublicId: { type: String, trim: true, default: '' },
    phoneNumber: { type: String, trim: true, default: '' },
    qualificationDocuments: [qualificationDocumentSchema],
    verificationStatus: { type: String, enum: ['draft', 'pending', 'verified', 'rejected'], default: 'draft' },
    isVerified: { type: Boolean, default: false },
    verificationNotes: { type: String, trim: true, default: '' },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    averageRating: { type: Number, default: 0 },
    totalJobsCompleted: { type: Number, default: 0 },
    totalAssignedJobs: { type: Number, default: 0 },
    isAvailable: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TechnicianProfile', technicianProfileSchema);
