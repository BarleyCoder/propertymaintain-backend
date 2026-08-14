const WorkOrder = require('../models/WorkOrder');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const Notification = require('../models/Notification');
const TechnicianProfile = require('../models/TechnicianProfile');
const WorkOrderUpdate = require('../models/WorkOrderUpdate');
const Property = require('../models/Property');
const User = require('../models/User');
const { validateImageFile, validateVideoFile, uploadImage, uploadVideo } = require('../utils/uploadService');

const normalizeCategory = (value) => String(value || '').trim().toLowerCase();

const getProfileSpecializationValues = (profile) => {
    if (!profile) return [];
    const values = [];
    if (profile.primarySpecialization) values.push(profile.primarySpecialization);
    if (Array.isArray(profile.specializations)) values.push(...profile.specializations);
    if (Array.isArray(profile.specialization)) values.push(...profile.specialization);
    if (profile.specialization && !Array.isArray(profile.specialization)) values.push(profile.specialization);
    return values.map((value) => normalizeCategory(value)).filter(Boolean);
};

const normalizeWorkOrderStatus = (status) => {
    if (!status) return '';
    return String(status).trim().toLowerCase();
};

const getTechnicianAssignmentScope = (req, res, workOrder) => {
    if (!workOrder) return false;
    const technicianId = workOrder.technicianId?.toString?.() || workOrder.technicianId;
    if (String(technicianId) !== String(req.user.id)) {
        res.status(403).json({ message: 'You are not authorized to update this work order.' });
        return false;
    }
    return true;
};

const createWorkOrder = async (req, res) => {
    try {
        const { request_id, technician_id, scheduled_date, notes } = req.body;
        const assignedBy = req.user.id;

        if (!request_id || !technician_id) {
            return res.status(400).json({ message: 'Request and technician are required' });
        }

        const request = await MaintenanceRequest.findById(request_id).populate('propertyId');
        if (!request) return res.status(404).json({ message: 'Maintenance request not found' });

        const property = await Property.findById(request.propertyId._id || request.propertyId);
        if (!property) return res.status(404).json({ message: 'Property not found' });

        if (String(property.landlordId) !== String(assignedBy)) {
            return res.status(403).json({ message: 'You are not authorized to assign a technician for this request.' });
        }

        const technician = await User.findById(technician_id);
        if (!technician || technician.role !== 'technician') {
            return res.status(400).json({ message: 'Selected user is not a valid technician.' });
        }

        const technicianProfile = await TechnicianProfile.findOne({ userId: technician_id });
        if (!technicianProfile) {
            return res.status(400).json({ message: 'Selected technician has no profile.' });
        }

        if (!technicianProfile.isVerified || technicianProfile.verificationStatus !== 'verified') {
            return res.status(403).json({ message: 'This technician is not verified and cannot be assigned.' });
        }

        if (!technicianProfile.isAvailable) {
            return res.status(400).json({ message: 'This technician is currently unavailable.' });
        }

        const requestCategory = normalizeCategory(request.category);
        const specializationValues = getProfileSpecializationValues(technicianProfile);
        const hasMatchingSpecialization = specializationValues.some((specialization) => specialization === requestCategory);

        if (!hasMatchingSpecialization) {
            return res.status(400).json({ message: 'Selected technician does not match the maintenance category.' });
        }

        const existingWorkOrder = await WorkOrder.findOne({ requestId: request._id, status: { $in: ['assigned', 'in_progress'] } });
        if (existingWorkOrder) {
            return res.status(400).json({ message: 'A work order for this request already exists.' });
        }

        const workOrder = await WorkOrder.create({
            requestId: request._id,
            technicianId: technician_id,
            assignedBy,
            scheduledDate: scheduled_date ? new Date(scheduled_date) : undefined,
            notes: notes?.trim(),
            status: 'assigned'
        });

        request.status = 'in_progress';
        await request.save();

        await Notification.create({
            userId: technician_id,
            message: `You have been assigned a new ${request.category} maintenance work order.`
        });

        res.status(201).json({ message: 'Work order created successfully', workOrder });
    } catch (err) {
        console.error('Create work order error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getLandlordWorkOrders = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const requests = await MaintenanceRequest.find({}).populate({ path: 'propertyId', match: { landlordId }, select: '_id' });
        const requestIds = requests.filter((r) => r.propertyId).map((r) => r._id);

        const workOrders = await WorkOrder.find({ requestId: { $in: requestIds } })
            .populate({ path: 'requestId', populate: [{ path: 'propertyId', select: 'name propertyCode' }, { path: 'tenantId', select: 'full_name email' }] })
            .populate('technicianId', 'full_name email phone_number')
            .populate('assignedBy', 'full_name email')
            .sort({ createdAt: -1 });

        res.status(200).json({ workOrders });
    } catch (err) {
        console.error('Get landlord work orders error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getTechnicianWorkOrders = async (req, res) => {
    try {
        const technicianId = req.user.id;
        const workOrders = await WorkOrder.find({ technicianId })
            .populate({ path: 'requestId', populate: [{ path: 'propertyId', select: 'name address propertyCode' }, { path: 'tenantId', select: 'full_name email' }] })
            .populate('assignedBy', 'full_name email')
            .populate('completedBy', 'full_name email')
            .sort({ createdAt: -1 });

        res.status(200).json({ workOrders });
    } catch (err) {
        console.error('Get technician work orders error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getWorkOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const workOrder = await WorkOrder.findById(id)
            .populate({ path: 'requestId', populate: [{ path: 'propertyId', select: 'name address propertyCode' }, { path: 'tenantId', select: 'full_name email' }] })
            .populate('technicianId', 'full_name email phone_number')
            .populate('assignedBy', 'full_name email')
            .populate('completedBy', 'full_name email');

        if (!workOrder) return res.status(404).json({ message: 'Work order not found' });

        if (String(workOrder.technicianId?._id || workOrder.technicianId) !== String(req.user.id)) {
            return res.status(403).json({ message: 'You are not authorized to view this work order.' });
        }

        res.status(200).json({ workOrder });
    } catch (err) {
        console.error('Get work order error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const startWorkOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const workOrder = await WorkOrder.findById(id);
        if (!workOrder) return res.status(404).json({ message: 'Work order not found' });

        if (!getTechnicianAssignmentScope(req, res, workOrder)) return;

        if (['completed', 'cancelled'].includes(normalizeWorkOrderStatus(workOrder.status))) {
            return res.status(400).json({ message: 'This work order cannot be started.' });
        }

        workOrder.status = 'in_progress';
        await workOrder.save();

        const request = await MaintenanceRequest.findById(workOrder.requestId);
        if (request) {
            request.status = 'in_progress';
            await request.save();
        }

        await WorkOrderUpdate.create({
            workOrderId: workOrder._id,
            updatedBy: req.user.id,
            statusUpdate: 'in_progress',
            comment: 'Work started by technician.'
        });

        res.status(200).json({ message: 'Work order started successfully.', workOrder });
    } catch (err) {
        console.error('Start work order error:', err);
        res.status(500).json({ message: 'Unable to update the work order. Please try again.' });
    }
};

const completeWorkOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { completionNotes, proofImageUrl } = req.body;
        const workOrder = await WorkOrder.findById(id);
        if (!workOrder) return res.status(404).json({ message: 'Work order not found' });

        if (!getTechnicianAssignmentScope(req, res, workOrder)) return;

        if (normalizeWorkOrderStatus(workOrder.status) === 'completed') {
            return res.status(400).json({ message: 'This work order is already completed.' });
        }

        workOrder.status = 'completed';
        workOrder.completedAt = new Date();
        workOrder.completedBy = req.user.id;
        workOrder.completionNotes = completionNotes?.trim() || workOrder.completionNotes || '';
        workOrder.proofImageUrl = proofImageUrl?.trim() || workOrder.proofImageUrl || '';
        await workOrder.save();

        const request = await MaintenanceRequest.findById(workOrder.requestId).populate('tenantId', '_id');
        if (request) {
            request.status = 'completed';
            await request.save();
            await Notification.create({
                userId: request.tenantId,
                message: `Maintenance work order #${workOrder._id} has been completed by the assigned technician.`
            });
        }

        await Notification.create({
            userId: workOrder.assignedBy,
            message: `Maintenance work order #${workOrder._id} has been completed by the assigned technician.`
        });

        await WorkOrderUpdate.create({
            workOrderId: workOrder._id,
            updatedBy: req.user.id,
            statusUpdate: 'completed',
            comment: completionNotes?.trim() || 'Work completed by technician.',
            proofImageUrl: proofImageUrl?.trim()
        });

        res.status(200).json({ message: 'Work completed successfully. The landlord has been notified.', workOrder });
    } catch (err) {
        console.error('Complete work order error:', err);
        res.status(500).json({ message: 'Unable to update the work order. Please try again.' });
    }
};

const updateWorkOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, comment, proof_image_url } = req.body;
        const updatedBy = req.user.id;

        const normalizedStatus = normalizeWorkOrderStatus(status);
        if (!['assigned', 'in_progress', 'completed', 'cancelled'].includes(normalizedStatus)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const workOrder = await WorkOrder.findById(id);
        if (!workOrder) return res.status(404).json({ message: 'Work order not found' });

        if (String(workOrder.technicianId) !== String(updatedBy)) {
            return res.status(403).json({ message: 'You are not authorized to update this work order.' });
        }

        workOrder.status = normalizedStatus;
        if (normalizedStatus === 'completed') {
            workOrder.completedAt = new Date();
            workOrder.completedBy = updatedBy;
            workOrder.completionNotes = comment?.trim() || workOrder.completionNotes || '';
            workOrder.proofImageUrl = proof_image_url?.trim() || workOrder.proofImageUrl || '';
        }
        await workOrder.save();

        await WorkOrderUpdate.create({
            workOrderId: workOrder._id,
            updatedBy,
            statusUpdate: normalizedStatus,
            comment: comment?.trim(),
            proofImageUrl: proof_image_url?.trim()
        });

        if (normalizedStatus === 'completed') {
            const request = await MaintenanceRequest.findById(workOrder.requestId).populate('tenantId', '_id');
            if (request) {
                request.status = 'completed';
                await request.save();
                await Notification.create({ userId: request.tenantId, message: `Your work order has been completed` });
                await Notification.create({ userId: workOrder.assignedBy, message: `Work order #${workOrder._id} has been completed` });
            }
        }

        res.status(200).json({ message: 'Work order updated successfully', workOrder });
    } catch (err) {
        console.error('Update work order status error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getAvailableTechniciansForRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const request = await MaintenanceRequest.findById(requestId);
        if (!request) return res.status(404).json({ message: 'Request not found' });

        const technicians = await TechnicianProfile.find({
            specializations: request.category,
            isAvailable: true
        }).populate('userId', 'full_name email phone_number');

        res.status(200).json({ technicians });
    } catch (err) {
        console.error('Get available technicians error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const unableToCompleteWorkOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason, notes } = req.body;
        const workOrder = await WorkOrder.findById(id);
        if (!workOrder) return res.status(404).json({ message: 'Work order not found' });

        if (!getTechnicianAssignmentScope(req, res, workOrder)) return;

        if (normalizeWorkOrderStatus(workOrder.status) === 'completed') {
            return res.status(400).json({ message: 'Cannot mark a completed work order as unable to complete.' });
        }

        if (!reason || reason.trim() === '') {
            return res.status(400).json({ message: 'A reason is required.' });
        }

        workOrder.status = 'unable_to_complete';
        workOrder.unableToCompleteAt = new Date();
        workOrder.unableToCompleteReason = reason.trim();
        workOrder.unableToCompleteNotes = notes?.trim() || '';
        await workOrder.save();

        const request = await MaintenanceRequest.findById(workOrder.requestId).populate('tenantId propertyId');
        if (request) {
            // Keep status as 'in_progress' but mark that it needs reassignment
            // Tenant and Landlord will be notified
            if (request.tenantId) {
                await Notification.create({
                    userId: request.tenantId,
                    message: `The technician assigned to work order #${workOrder._id} is unable to complete the task. Reason: ${reason}. Your property manager will reassign this task.`
                });
            }
        }

        if (workOrder.assignedBy) {
            await Notification.create({
                userId: workOrder.assignedBy,
                message: `Technician is unable to complete work order #${workOrder._id}. Reason: ${reason}. You may need to reassign this task.`
            });
        }

        await WorkOrderUpdate.create({
            workOrderId: workOrder._id,
            updatedBy: req.user.id,
            statusUpdate: 'unable_to_complete',
            comment: `Unable to complete - Reason: ${reason}${notes ? ` - Notes: ${notes}` : ''}`
        });

        res.status(200).json({ message: 'Status updated. The landlord and tenant have been notified.', workOrder });
    } catch (err) {
        console.error('Unable to complete work order error:', err);
        res.status(500).json({ message: 'Unable to update the work order. Please try again.' });
    }
};

const uploadCompletionEvidence = async (req, res) => {
    try {
        const { id } = req.params;
        const technicianId = req.user.id;

        if (!req.file) {
            return res.status(400).json({ message: 'No file provided' });
        }

        // Find work order
        const workOrder = await WorkOrder.findById(id);
        if (!workOrder) {
            return res.status(404).json({ message: 'Work order not found' });
        }

        // Verify technician assigned to this work order
        if (String(workOrder.technicianId) !== String(technicianId)) {
            return res.status(403).json({ message: 'You are not authorized to upload evidence for this work order' });
        }

        // Determine file type (image or video)
        let uploadResult;
        const ext = req.file.mimetype.split('/')[0];
        
        if (ext === 'image') {
            const validation = validateImageFile(req.file);
            if (!validation.valid) {
                return res.status(400).json({ message: validation.error });
            }
            uploadResult = await uploadImage(req.file, 'property-maintenance/work-orders/completion');
            uploadResult.resourceType = 'image';
        } else if (ext === 'video') {
            const validation = validateVideoFile(req.file);
            if (!validation.valid) {
                return res.status(400).json({ message: validation.error });
            }
            uploadResult = await uploadVideo(req.file, 'property-maintenance/work-orders/completion');
            uploadResult.resourceType = 'video';
        } else {
            return res.status(400).json({ message: 'Invalid file type. Only images and videos are allowed' });
        }

        // Add evidence to work order
        if (!workOrder.completionEvidence) {
            workOrder.completionEvidence = [];
        }
        workOrder.completionEvidence.push(uploadResult);
        await workOrder.save();

        res.status(200).json({ 
            message: 'Evidence uploaded successfully', 
            evidence: uploadResult,
            workOrder 
        });
    } catch (err) {
        console.error('Upload completion evidence error:', err);
        res.status(500).json({ message: 'Error uploading evidence', error: err.message });
    }
};

module.exports = {
    createWorkOrder,
    getLandlordWorkOrders,
    getTechnicianWorkOrders,
    getWorkOrder,
    startWorkOrder,
    completeWorkOrder,
    updateWorkOrderStatus,
    getAvailableTechniciansForRequest,
    unableToCompleteWorkOrder,
    uploadCompletionEvidence
};
