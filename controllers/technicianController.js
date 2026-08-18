const TechnicianProfile = require('../models/TechnicianProfile');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const WorkOrder = require('../models/WorkOrder');
const User = require('../models/User');
const { validateImageFile, validateDocumentFile, uploadProfilePhoto: uploadProfilePhotoToCloudinary, uploadDocument, deleteFile } = require('../utils/uploadService');

const normalizeCategory = (value) => String(value || '').trim().toLowerCase();

const normalizeSpecializations = (value) => {
    const list = Array.isArray(value) ? value : value ? [value] : [];
    return list
        .map((item) => normalizeCategory(item))
        .filter(Boolean)
        .filter((item, i, arr) => arr.indexOf(item) === i);
};

const getProfileSpecializationValues = (profile) => {
    if (!profile) return [];
    const values = [];
    if (profile.primarySpecialization) values.push(profile.primarySpecialization);
    if (Array.isArray(profile.specializations)) values.push(...profile.specializations);
    if (Array.isArray(profile.specialization)) values.push(...profile.specialization);
    if (profile.specialization && !Array.isArray(profile.specialization)) values.push(profile.specialization);
    return values.map((value) => normalizeCategory(value)).filter(Boolean);
};

const profileHasRequiredFields = (profile) => {
    if (!profile) return false;
    const requiredStrings = [
        profile.profilePhoto,
        profile.primarySpecialization,
        profile.bio,
        profile.serviceLocation,
        profile.phoneNumber
    ];
    if (requiredStrings.some((value) => !value || !String(value).trim())) return false;
    if (!Number.isFinite(Number(profile.yearsOfExperience)) || Number(profile.yearsOfExperience) < 0) return false;
    if (!Array.isArray(profile.certifications) || profile.certifications.length === 0) return false;
    if (!Array.isArray(profile.qualificationDocuments) || profile.qualificationDocuments.length === 0) return false;
    if (typeof profile.isAvailable !== 'boolean') return false;
    return true;
};

const updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            primarySpecialization,
            specializations,
            otherSpecializations,
            yearsOfExperience,
            certifications,
            bio,
            isAvailable,
            serviceLocation,
            serviceRadius,
            preferredWorkingHours,
            emergencyAfterHours,
            profilePhoto,
            phoneNumber,
            qualificationDocuments
        } = req.body;

        let profile = await TechnicianProfile.findOne({ userId });
        if (!profile) {
            profile = new TechnicianProfile({ userId, verificationStatus: 'draft', isVerified: false });
        }

        const normalizedSpecializations = normalizeSpecializations(specializations);
        if (normalizedSpecializations.length > 0) profile.specializations = normalizedSpecializations;
        if (primarySpecialization !== undefined) profile.primarySpecialization = String(primarySpecialization).trim().toLowerCase();
        if (otherSpecializations !== undefined) profile.otherSpecializations = Array.isArray(otherSpecializations) ? otherSpecializations.map((item) => String(item).trim()).filter(Boolean) : [];
        if (yearsOfExperience !== undefined) profile.yearsOfExperience = Number(yearsOfExperience);
        if (certifications !== undefined) profile.certifications = Array.isArray(certifications) ? certifications.map((item) => String(item).trim()).filter(Boolean) : [];
        if (bio !== undefined) profile.bio = String(bio).trim();
        if (serviceLocation !== undefined) profile.serviceLocation = String(serviceLocation).trim();
        if (serviceRadius !== undefined) profile.serviceRadius = Number(serviceRadius) || 0;
        if (preferredWorkingHours !== undefined) profile.preferredWorkingHours = String(preferredWorkingHours).trim();
        if (emergencyAfterHours !== undefined) profile.emergencyAfterHours = Boolean(emergencyAfterHours);
        if (profilePhoto !== undefined) profile.profilePhoto = String(profilePhoto).trim();
        if (phoneNumber !== undefined) profile.phoneNumber = String(phoneNumber).trim();
        if (qualificationDocuments !== undefined) profile.qualificationDocuments = Array.isArray(qualificationDocuments) ? qualificationDocuments : [];
        if (isAvailable !== undefined) profile.isAvailable = Boolean(isAvailable);

        const user = await User.findById(userId);
        if (user && !profile.phoneNumber && user.phone_number) {
            profile.phoneNumber = user.phone_number;
        }

        if (!profile.verificationStatus) {
            profile.verificationStatus = 'draft';
        }
        profile.isVerified = false;
        profile.verifiedAt = null;
        profile.verifiedBy = null;

        await profile.save();

        res.status(200).json({ message: 'Profile saved successfully.', profile });
    } catch (err) {
        console.error('Update technician profile error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const submitForVerification = async (req, res) => {
    try {
        const userId = req.user.id;
        const profile = await TechnicianProfile.findOne({ userId });
        if (!profile) {
            return res.status(400).json({ message: 'Please complete your technician profile before submitting it for verification.' });
        }

        if (!profileHasRequiredFields(profile)) {
            return res.status(400).json({ message: 'Please complete your technician profile before submitting it for verification.' });
        }

        profile.verificationStatus = 'pending';
        profile.isVerified = false;
        profile.verificationNotes = '';
        profile.verifiedAt = null;
        profile.verifiedBy = null;

        await profile.save();

        res.status(200).json({ message: 'Profile submitted for verification successfully.', profile });
    } catch (err) {
        console.error('Submit technician profile for verification error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const profile = await TechnicianProfile.findOne({ userId }).populate('userId', 'full_name email phone_number');
        if (!profile) return res.status(404).json({ message: 'Technician profile not found' });
        res.status(200).json({ profile });
    } catch (err) {
        console.error('Get technician profile error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getPendingTechnicianProfiles = async (req, res) => {
    try {
        const profiles = await TechnicianProfile.find({ verificationStatus: 'pending' })
            .populate('userId', 'full_name email phone_number role')
            .sort({ createdAt: -1 });

        res.status(200).json({ technicians: profiles });
    } catch (err) {
        console.error('Get pending technicians error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getAllTechnicianProfiles = async (req, res) => {
    try {
        const profiles = await TechnicianProfile.find({})
            .populate('userId', 'full_name email phone_number role')
            .sort({ createdAt: -1 });

        res.status(200).json({ technicians: profiles });
    } catch (err) {
        console.error('Get all technicians error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const verifyTechnician = async (req, res) => {
    try {
        const { technicianId } = req.params;
        const { verificationNotes } = req.body;

        const profile = await TechnicianProfile.findOne({ userId: technicianId });
        if (!profile) return res.status(404).json({ message: 'Technician profile not found' });

        profile.verificationStatus = 'verified';
        profile.isVerified = true;
        profile.verificationNotes = verificationNotes?.trim() || '';
        profile.verifiedAt = new Date();
        profile.verifiedBy = req.user.id;

        await profile.save();

        res.status(200).json({ message: 'Technician approved successfully.', profile });
    } catch (err) {
        console.error('Verify technician error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const rejectTechnician = async (req, res) => {
    try {
        const { technicianId } = req.params;
        const { verificationNotes } = req.body;

        const profile = await TechnicianProfile.findOne({ userId: technicianId });
        if (!profile) return res.status(404).json({ message: 'Technician profile not found' });

        profile.verificationStatus = 'rejected';
        profile.isVerified = false;
        profile.verificationNotes = verificationNotes?.trim() || 'Profile rejected.';
        profile.verifiedAt = null;
        profile.verifiedBy = null;

        await profile.save();

        res.status(200).json({ message: 'Technician rejected successfully.', profile });
    } catch (err) {
        console.error('Reject technician error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getAvailableTechniciansForRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const request = await MaintenanceRequest.findById(requestId).populate('propertyId', 'landlordId');
        if (!request) return res.status(404).json({ message: 'Request not found' });

        const requestCategory = normalizeCategory(request.category);
        const technicians = await TechnicianProfile.find({
            isAvailable: true,
            isVerified: true,
            verificationStatus: 'verified'
        }).populate('userId', 'full_name email phone_number role');

        const validTechnicians = technicians.filter((profile) => {
            if (!profile.userId || profile.userId.role !== 'technician') return false;
            const specializationValues = getProfileSpecializationValues(profile);
            return specializationValues.some((specialization) => specialization === requestCategory);
        });

        res.status(200).json({ technicians: validTechnicians });
    } catch (err) {
        console.error('Get available technicians error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getTechnicianHistoryForLandlord = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const workOrders = await WorkOrder.find({ assignedBy: landlordId })
            .populate('technicianId', 'full_name email phone_number')
            .sort({ createdAt: -1 });

        const map = new Map();
        workOrders.forEach((order) => {
            const techId = order.technicianId._id.toString();
            const existing = map.get(techId) || { technician: order.technicianId, totalAssigned: 0, completed: 0, ratings: [] };
            existing.totalAssigned += 1;
            if (order.status === 'completed') existing.completed += 1;
            map.set(techId, existing);
        });

        const technicianHistory = [];
        for (const [techId, entry] of map.entries()) {
            const profile = await TechnicianProfile.findOne({ userId: techId });
            technicianHistory.push({
                technician: entry.technician,
                totalAssigned: entry.totalAssigned,
                totalCompleted: entry.completed,
                averageRating: profile?.averageRating ?? 0,
                primarySpecialization: profile?.primarySpecialization || '',
                specializations: profile?.specializations || [],
                yearsOfExperience: profile?.yearsOfExperience || 0
            });
        }

        res.status(200).json({ technicians: technicianHistory });
    } catch (err) {
        console.error('Get technician history error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const uploadProfilePhoto = async (req, res) => {
    try {
        const userId = req.user.id;

        if (!req.file) {
            return res.status(400).json({ message: 'No image file provided' });
        }

        // Validate file
        const validation = validateImageFile(req.file);
        if (!validation.valid) {
            return res.status(400).json({ message: validation.error });
        }

        // Get or create technician profile
        let profile = await TechnicianProfile.findOne({ userId });
        if (!profile) {
            profile = new TechnicianProfile({ userId, verificationStatus: 'draft', isVerified: false });
        }

        // If there's an existing profile photo, try to delete it from Cloudinary
        if (profile.profilePhoto && profile.profilePhotoPublicId) {
            await deleteFile(profile.profilePhotoPublicId);
        }

        // Upload new photo to Cloudinary
        const uploadResult = await uploadProfilePhotoToCloudinary(req.file, 'property-maintenance/technicians/profile');

        // Update profile
        profile.profilePhoto = uploadResult.url;
        profile.profilePhotoPublicId = uploadResult.publicId;
        profile.isVerified = false;
        profile.verifiedAt = null;
        profile.verifiedBy = null;
        await profile.save();

        res.status(200).json({ 
            message: 'Profile photo uploaded successfully', 
            profilePhoto: uploadResult.url,
            profile 
        });
    } catch (err) {
        console.error('Upload profile photo error:', err);
        res.status(500).json({ message: 'Error uploading profile photo', error: err.message });
    }
};

const uploadQualificationDocument = async (req, res) => {
    try {
        const userId = req.user.id;
        const { title } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'No document file provided' });
        }

        if (!title || !title.trim()) {
            return res.status(400).json({ message: 'Qualification title is required' });
        }

        // Validate file
        const validation = validateDocumentFile(req.file);
        if (!validation.valid) {
            return res.status(400).json({ message: validation.error });
        }

        // Get or create technician profile
        let profile = await TechnicianProfile.findOne({ userId });
        if (!profile) {
            profile = new TechnicianProfile({ userId, verificationStatus: 'draft', isVerified: false });
        }

        // Upload document to Cloudinary
        const uploadResult = await uploadDocument(req.file, 'property-maintenance/technicians/qualifications');

        // Add to qualifications array
        if (!profile.qualificationDocuments) {
            profile.qualificationDocuments = [];
        }
        profile.qualificationDocuments.push({
            name: title.trim(),
            url: uploadResult.url,
            type: 'document',
            uploadedAt: new Date()
        });

        // Reset verification status
        profile.isVerified = false;
        profile.verifiedAt = null;
        profile.verifiedBy = null;
        await profile.save();

        res.status(200).json({ 
            message: 'Qualification document uploaded successfully', 
            qualification: profile.qualificationDocuments[profile.qualificationDocuments.length - 1],
            profile 
        });
    } catch (err) {
        console.error('Upload qualification document error:', err);
        res.status(500).json({ message: 'Error uploading qualification document', error: err.message });
    }
};

module.exports = {
    updateProfile,
    submitForVerification,
    getProfile,
    getPendingTechnicianProfiles,
    getAllTechnicianProfiles,
    verifyTechnician,
    rejectTechnician,
    getAvailableTechniciansForRequest,
    getTechnicianHistoryForLandlord,
    uploadProfilePhoto,
    uploadQualificationDocument
};
