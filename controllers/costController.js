const MaintenanceCost = require('../models/MaintenanceCost');
const Property = require('../models/Property');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const WorkOrder = require('../models/WorkOrder');

const toMoney = (value) => {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) {
        return null;
    }
    return amount;
};

const getLandlordCosts = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const costs = await MaintenanceCost.find({ landlordId })
            .populate('propertyId', 'name propertyCode address')
            .populate('maintenanceRequestId', 'category description status')
            .populate('workOrderId', 'status completionNotes')
            .sort({ createdAt: -1 });

        res.status(200).json({ costs });
    } catch (err) {
        console.error('Get landlord costs error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getLandlordCostSummary = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const costs = await MaintenanceCost.find({ landlordId });

        const total = costs.reduce((sum, item) => sum + Number(item.amount || 0), 0);
        const completed = costs
            .filter((item) => item.status === 'completed')
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);
        const pending = costs
            .filter((item) => item.status === 'pending' || item.status === 'in_progress')
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

        res.status(200).json({
            total,
            completed,
            pending,
            count: costs.length,
            costs
        });
    } catch (err) {
        console.error('Get landlord cost summary error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const addCost = async (req, res) => {
    try {
        if (req.user.role !== 'landlord') {
            return res.status(403).json({ message: 'Only landlords can record maintenance costs.' });
        }

        const landlordId = req.user.id;
        const {
            propertyId,
            maintenanceRequestId,
            workOrderId,
            category,
            itemName,
            quantity,
            amount,
            description,
            status = 'completed'
        } = req.body;

        if (!propertyId || !category || !itemName) {
            return res.status(400).json({ message: 'Property, category, and item name are required.' });
        }

        const moneyValue = toMoney(amount);
        if (moneyValue === null) {
            return res.status(400).json({ message: 'A valid non-negative amount is required.' });
        }

        const property = await Property.findOne({ _id: propertyId, landlordId });
        if (!property) {
            return res.status(403).json({ message: 'You are not authorized to record costs for this property.' });
        }

        if (maintenanceRequestId) {
            const request = await MaintenanceRequest.findOne({
                _id: maintenanceRequestId,
                propertyId,
                tenantId: { $exists: true }
            });
            if (!request) {
                return res.status(400).json({ message: 'Invalid maintenance request for this property.' });
            }
        }

        if (workOrderId) {
            const workOrder = await WorkOrder.findOne({ _id: workOrderId, requestId: maintenanceRequestId || { $exists: true } });
            if (!workOrder) {
                return res.status(400).json({ message: 'Invalid work order for this property.' });
            }
        }

        const validStatuses = ['pending', 'in_progress', 'completed'];
        const normalizedStatus = validStatuses.includes(status) ? status : 'completed';

        const cost = await MaintenanceCost.create({
            landlordId,
            propertyId,
            maintenanceRequestId: maintenanceRequestId || null,
            workOrderId: workOrderId || null,
            category: String(category).trim(),
            itemName: String(itemName).trim(),
            quantity: quantity ? String(quantity).trim() : '',
            amount: moneyValue,
            description: description ? String(description).trim() : '',
            status: normalizedStatus
        });

        res.status(201).json({ message: 'Cost recorded successfully.', cost });
    } catch (err) {
        console.error('Create cost error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

module.exports = {
    getLandlordCosts,
    getLandlordCostSummary,
    addCost
};
