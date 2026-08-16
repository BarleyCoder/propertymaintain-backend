const MaintenanceRequest = require('../models/MaintenanceRequest');
const Property = require('../models/Property');
const Notification = require('../models/Notification');
const PropertyAccess = require('../models/PropertyAccess');
const { validateImageFile, uploadImage } = require('../utils/uploadService');

const submitRequest = async (req, res) => {
    try {
        const tenantId = req.user.id;
        let { property_id, category, description, priority, images } = req.body;

        if (!category || !description || !priority) {
            return res.status(400).json({ message: 'Category, description, and priority are required' });
        }

        priority = String(priority).trim().toLowerCase();
        if (priority === 'urgent') {
            priority = 'emergency';
        }

        const validPriorities = ['low', 'medium', 'high', 'emergency'];
        if (!validPriorities.includes(priority)) {
            return res.status(400).json({ message: 'Invalid priority value' });
        }

        if (!property_id) {
            return res.status(400).json({ message: 'Property ID is required' });
        }

        // Check if tenant has approved access to this property
        const propertyAccess = await PropertyAccess.findOne({
            tenantId,
            propertyId: property_id,
            status: 'approved'
        });

        if (!propertyAccess) {
            return res.status(403).json({ message: 'You do not have access to this property' });
        }

        const property = await Property.findById(property_id);
        if (!property) {
            return res.status(400).json({ message: 'Property not found' });
        }

        const request = await MaintenanceRequest.create({
            tenantId,
            propertyId: property._id,
            category,
            description: description.trim(),
            priority,
            status: 'pending',
            images: Array.isArray(images) ? images : []
        });

        await Notification.create({
            userId: property.landlordId,
            message: `New maintenance request from ${req.user.full_name || 'a tenant'} for ${category}`
        });

        res.status(201).json({ message: 'Maintenance request submitted successfully', request });
    } catch (err) {
        console.error('Submit request error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getTenantRequests = async (req, res) => {
    try {
        const tenantId = req.user.id;
        const requests = await MaintenanceRequest.find({ tenantId })
            .populate('propertyId', 'name address propertyCode')
            .sort({ createdAt: -1 });
        res.status(200).json({ requests });
    } catch (err) {
        console.error('Get tenant requests error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getLandlordRequests = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const properties = await Property.find({ landlordId }).select('_id');
        const propertyIds = properties.map((p) => p._id);

        const requests = await MaintenanceRequest.find({ propertyId: { $in: propertyIds } })
            .populate('propertyId', 'name propertyCode')
            .populate('tenantId', 'full_name email phone_number')
            .sort({ createdAt: -1 });

        res.status(200).json({ requests });
    } catch (err) {
        console.error('Get landlord requests error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const request = await MaintenanceRequest.findById(id)
            .populate('propertyId', 'name address propertyCode')
            .populate('tenantId', 'full_name email phone_number');

        if (!request) return res.status(404).json({ message: 'Request not found' });
        res.status(200).json({ request });
    } catch (err) {
        console.error('Get request error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const updateRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['approved', 'rejected', 'in_progress', 'completed'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const request = await MaintenanceRequest.findById(id).populate('tenantId', 'full_name');
        if (!request) return res.status(404).json({ message: 'Request not found' });

        request.status = status;
        await request.save();

        await Notification.create({
            userId: request.tenantId._id,
            message: `Your maintenance request has been ${status}`
        });

        res.status(200).json({ message: 'Request status updated successfully', request });
    } catch (err) {
        console.error('Update request status error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const uploadRequestImage = async (req, res) => {
    try {
        const { id } = req.params;
        const tenantId = req.user.id;

        if (!req.file) {
            return res.status(400).json({ message: 'No image file provided' });
        }

        // Validate file
        const validation = validateImageFile(req.file);
        if (!validation.valid) {
            return res.status(400).json({ message: validation.error });
        }

        // Find maintenance request
        const request = await MaintenanceRequest.findById(id);
        if (!request) {
            return res.status(404).json({ message: 'Maintenance request not found' });
        }

        // Verify tenant owns this request
        if (String(request.tenantId) !== String(tenantId)) {
            return res.status(403).json({ message: 'You are not authorized to upload images for this request' });
        }

        // Upload to Cloudinary
        const uploadResult = await uploadImage(req.file, 'property-maintenance/requests');

        // Add image to request
        if (!request.images) {
            request.images = [];
        }
        request.images.push(uploadResult);
        await request.save();

        res.status(200).json({ 
            message: 'Image uploaded successfully', 
            image: uploadResult,
            request 
        });
    } catch (err) {
        console.error('Upload request image error:', err);
        res.status(500).json({ message: 'Error uploading image', error: err.message });
    }
};

module.exports = { submitRequest, getTenantRequests, getLandlordRequests, getRequest, updateRequestStatus, uploadRequestImage };
