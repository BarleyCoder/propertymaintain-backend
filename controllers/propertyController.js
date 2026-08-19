const { customAlphabet } = require('nanoid');
const Property = require('../models/Property');
const User = require('../models/User');
const Notification = require('../models/Notification');
const TenantPropertyJoinRequest = require('../models/TenantPropertyJoinRequest');
const PropertyAccess = require('../models/PropertyAccess');

const generatePropertyCode = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 6);

const buildPropertyCode = () => `PROP-${generatePropertyCode()}`;

const addProperty = async (req, res) => {
    try {
        if (req.user.role !== 'landlord') {
            return res.status(403).json({ message: 'Only landlords can create properties' });
        }

        const landlordId = req.user.id;
        const { name, property_type, address, city, state, country, bedrooms, bathrooms, description, postal_code } = req.body;

        if (!name || !property_type || !address || !city || !state || bedrooms === undefined || bathrooms === undefined) {
            return res.status(400).json({ message: 'Name, property type, address, city, state, bedrooms and bathrooms are required' });
        }

        let propertyCode;
        let unique = false;
        while (!unique) {
            propertyCode = buildPropertyCode();
            const existing = await Property.findOne({ propertyCode });
            if (!existing) unique = true;
        }

        const property = await Property.create({
            landlordId,
            name: name.trim(),
            propertyType: property_type.trim(),
            address: address.trim(),
            city: city.trim(),
            state: state.trim(),
            country: country?.trim() || '',
            bedrooms: Number(bedrooms),
            bathrooms: Number(bathrooms),
            description: description?.trim(),
            postalCode: postal_code?.trim(),
            propertyCode,
            status: 'available'
        });

        res.status(201).json({ message: 'Property added successfully', property });
    } catch (err) {
        console.error('Add property error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getLandlordProperties = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const properties = await Property.find({ landlordId }).populate('tenantId', 'full_name email phone_number');
        res.status(200).json({ properties });
    } catch (err) {
        console.error('Get landlord properties error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getProperty = async (req, res) => {
    try {
        const { id } = req.params;
        const property = await Property.findById(id).populate('landlordId', 'full_name email').populate('tenantId', 'full_name email');
        if (!property) return res.status(404).json({ message: 'Property not found' });
        res.status(200).json({ property });
    } catch (err) {
        console.error('Get property error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const assignTenant = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.body;

        const property = await Property.findById(id);
        if (!property) return res.status(404).json({ message: 'Property not found' });
        if (property.landlordId.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You do not own this property' });
        }

        const tenant = await User.findById(tenant_id);
        if (!tenant || tenant.role !== 'tenant') {
            return res.status(400).json({ message: 'Valid tenant is required' });
        }

        property.tenantId = tenant._id;
        property.status = 'occupied';
        await property.save();

        res.status(200).json({ message: 'Tenant assigned successfully', property });
    } catch (err) {
        console.error('Assign tenant error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const createJoinRequest = async (req, res) => {
    try {
        const tenantId = req.user.id;
        const { property_code } = req.body;

        if (!property_code) {
            return res.status(400).json({ message: 'Property code is required' });
        }

        const property = await Property.findOne({ propertyCode: property_code.trim().toUpperCase() });
        if (!property) {
            return res.status(404).json({ message: 'Invalid property code. Please check the code and try again.' });
        }

        // Check if tenant already has any active (pending or approved) access to ANY property
        const activeAccess = await PropertyAccess.findOne({
            tenantId,
            status: { $in: ['pending', 'approved'] }
        });
        if (activeAccess) {
            return res.status(400).json({ message: 'You already have an active property access request or approval. Please complete or cancel it before joining another property.' });
        }

        // Check if tenant already has approved access to this property
        const approvedAccess = await PropertyAccess.findOne({
            tenantId,
            propertyId: property._id,
            status: 'approved'
        });
        if (approvedAccess) {
            return res.status(400).json({ message: 'You already have access to this property.' });
        }

        // Check if tenant already has a pending request for this property
        const pendingRequest = await PropertyAccess.findOne({
            tenantId,
            propertyId: property._id,
            status: 'pending'
        });
        if (pendingRequest) {
            return res.status(400).json({ message: 'Your request for this property is already pending.' });
        }

        // Create PropertyAccess record (this replaces the old TenantPropertyJoinRequest logic)
        const propertyAccess = await PropertyAccess.create({
            tenantId,
            propertyId: property._id,
            status: 'pending'
        });

        await Notification.create({
            userId: property.landlordId,
            message: `New property join request for ${property.name} (${property.propertyCode}) from tenant ${req.user.full_name || 'a tenant'}`
        });

        res.status(201).json({
            message: 'Property access request submitted successfully. Waiting for landlord approval.',
            propertyAccess
        });
    } catch (err) {
        console.error('Create join request error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getTenantJoinRequests = async (req, res) => {
    try {
        const tenantId = req.user.id;
        const requests = await PropertyAccess.find({ tenantId })
            .populate('propertyId', 'name address propertyCode landlordId')
            .sort({ requestedAt: -1 });
        res.status(200).json({ requests });
    } catch (err) {
        console.error('Get tenant join requests error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getLandlordJoinRequests = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const properties = await Property.find({ landlordId }).select('_id');
        const propertyIds = properties.map((p) => p._id);

        const requests = await PropertyAccess.find({ propertyId: { $in: propertyIds } })
            .populate('tenantId', 'full_name email phone_number')
            .populate('propertyId', 'name propertyCode')
            .sort({ requestedAt: -1 });

        res.status(200).json({ requests });
    } catch (err) {
        console.error('Get landlord join requests error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const updateJoinRequestStatus = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const { id } = req.params;
        const { status } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const pendingRequest = await PropertyAccess.findById(id)
            .populate('propertyId')
            .populate('tenantId', 'full_name email');

        if (!pendingRequest) {
            return res.status(404).json({ message: 'Join request not found' });
        }

        if (pendingRequest.status !== 'pending') {
            return res.status(400).json({ message: 'Only pending join requests can be updated' });
        }

        if (pendingRequest.propertyId.landlordId.toString() !== landlordId) {
            return res.status(403).json({ message: 'You are not authorized to update this join request' });
        }

        const update = { status };
        if (status === 'approved') {
            update.approvedAt = Date.now();
            update.approvedBy = landlordId;
        } else if (status === 'rejected') {
            update.rejectedAt = Date.now();
            update.rejectedBy = landlordId;
        }

        const request = await PropertyAccess.findOneAndUpdate(
            { _id: id, status: 'pending' },
            update,
            { new: true }
        )
            .populate('propertyId')
            .populate('tenantId', 'full_name email');

        if (!request) {
            return res.status(409).json({ message: 'This join request has already been processed.' });
        }

        await Notification.create({
            userId: request.tenantId._id,
            message: status === 'approved'
                ? `You have been successfully added to ${request.propertyId.name}.`
                : `Your request to join ${request.propertyId.name} was rejected.`
        });

        res.status(200).json({ message: `Join request ${status} successfully`, request });
    } catch (err) {
        console.error('Update join request status error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const updateProperty = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, address, state, property_type } = req.body;

        const property = await Property.findById(id);
        if (!property) return res.status(404).json({ message: 'Property not found' });

        if (name) property.name = name.trim();
        if (address) property.address = address.trim();
        if (state) property.state = state.trim();
        if (property_type) property.propertyType = property_type.trim();

        await property.save();
        res.status(200).json({ message: 'Property updated successfully', property });
    } catch (err) {
        console.error('Update property error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getTenantAccessibleProperties = async (req, res) => {
    try {
        const tenantId = req.user.id;
        const approvedAccess = await PropertyAccess.find({
            tenantId,
            status: 'approved'
        }).populate('propertyId');

        const properties = approvedAccess.map(access => access.propertyId);

        res.status(200).json({ properties });
    } catch (err) {
        console.error('Get tenant accessible properties error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getLandlordApprovedTenants = async (req, res) => {
    try {
        const landlordId = req.user.id;
        
        // Get all properties owned by this landlord
        const properties = await Property.find({ landlordId }).select('_id');
        const propertyIds = properties.map((p) => p._id);

        // Get all approved PropertyAccess records for these properties
        const approvedTenants = await PropertyAccess.find({
            propertyId: { $in: propertyIds },
            status: 'approved'
        })
            .populate('tenantId', 'full_name email phone_number')
            .populate('propertyId', 'name propertyCode')
            .sort({ approvedAt: -1 });

        res.status(200).json({ approvedTenants });
    } catch (err) {
        console.error('Get landlord approved tenants error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const updateLandlordTenant = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const { propertyId, tenantId } = req.params;

        // Verify property exists and belongs to the landlord
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(404).json({ message: 'Property not found' });
        }
        if (property.landlordId.toString() !== landlordId) {
            return res.status(403).json({ message: 'You do not own this property' });
        }

        // Verify approved PropertyAccess record exists
        const propertyAccess = await PropertyAccess.findOne({
            tenantId,
            propertyId,
            status: 'approved'
        });
        if (!propertyAccess) {
            return res.status(403).json({ message: 'Tenant is not approved for this property' });
        }

        // Get the tenant user
        const tenant = await User.findById(tenantId);
        if (!tenant) {
            return res.status(404).json({ message: 'Tenant not found' });
        }

        // Validate update fields
        const allowedFields = ['full_name', 'phone_number'];
        const allowedUpdates = {};

        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                const value = req.body[field];
                if (field === 'full_name') {
                    const trimmed = String(value || '').trim();
                    if (!trimmed) {
                        return res.status(400).json({ message: 'Full name is required.' });
                    }
                    allowedUpdates.full_name = trimmed;
                }

                if (field === 'phone_number') {
                    allowedUpdates.phone_number = value === null || value === undefined || String(value).trim() === '' ? '' : String(value).trim();
                }
            }
        }

        if (Object.keys(allowedUpdates).length === 0) {
            return res.status(400).json({ message: 'No valid tenant fields were provided for update.' });
        }

        // Update tenant
        Object.assign(tenant, allowedUpdates);
        await tenant.save();

        res.status(200).json({
            message: 'Tenant updated successfully.',
            tenant: {
                id: tenant._id,
                full_name: tenant.full_name,
                email: tenant.email,
                phone_number: tenant.phone_number || '',
                role: tenant.role
            }
        });
    } catch (err) {
        console.error('Update landlord tenant error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

module.exports = {
    addProperty,
    getLandlordProperties,
    getProperty,
    assignTenant,
    createJoinRequest,
    getTenantJoinRequests,
    getLandlordJoinRequests,
    updateJoinRequestStatus,
    updateProperty,
    getTenantAccessibleProperties,
    getLandlordApprovedTenants,
    updateLandlordTenant
};
