const WorkOrder = require('../models/WorkOrder');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const { createNotification } = require('./notificationController');

// 1. CREATE WORK ORDER (landlord assigns technician)
const createWorkOrder = async (req, res) => {
    try {
        const { request_id, requestId, technician_id, technicianId, scheduled_date, scheduledDate, notes } = req.body;
        const assigned_by = req.user.id || req.user._id;

        const targetRequestId = requestId || request_id;
        const targetTechnicianId = technicianId || technician_id;

        if (!targetRequestId || !targetTechnicianId) {
            return res.status(400).json({ message: 'Request ID and Technician ID are required' });
        }

        // Update maintenance request status to 'In Progress'
        const request = await MaintenanceRequest.findByIdAndUpdate(
            targetRequestId,
            { status: 'In Progress' },
            { new: true }
        );

        if (!request) {
            return res.status(404).json({ message: 'Maintenance request not found' });
        }

        // Create the work order
        const workOrder = await WorkOrder.create({
            request: targetRequestId,
            technician: targetTechnicianId,
            assignedBy: assigned_by,
            scheduledDate: scheduledDate || scheduled_date,
            notes,
            status: 'assigned',
        });

        // Notify technician
        if (typeof createNotification === 'function') {
            await createNotification(
                targetTechnicianId,
                'You have been assigned a new work order.'
            );
        }

        res.status(201).json({
            message: 'Work order created successfully',
            workOrderId: workOrder._id,
            workOrder,
        });
    } catch (error) {
        console.error('Error creating work order:', error.message);
        res.status(500).json({ message: 'Error creating work order', error: error.message });
    }
};

// 2. GET ALL WORK ORDERS FOR A LANDLORD
const getLandlordWorkOrders = async (req, res) => {
    try {
        const landlord_id = req.user.id || req.user._id;

        const workOrders = await WorkOrder.find({ assignedBy: landlord_id })
            .populate({
                path: 'request',
                populate: { path: 'tenant', select: 'fullName email phone propertyAddress' }
            })
            .populate('technician', 'fullName email phone')
            .sort({ createdAt: -1 });

        res.status(200).json({ workOrders });
    } catch (error) {
        console.error('Get Landlord Work Orders Error:', error.message);
        res.status(500).json({ message: 'Error fetching work orders', error: error.message });
    }
};

// 3. GET ALL WORK ORDERS FOR A TECHNICIAN
const getTechnicianWorkOrders = async (req, res) => {
    try {
        const technician_id = req.user.id || req.user._id;

        const workOrders = await WorkOrder.find({ technician: technician_id })
            .populate({
                path: 'request',
                populate: { path: 'tenant', select: 'fullName email phone propertyAddress' }
            })
            .populate('assignedBy', 'fullName email phone')
            .sort({ createdAt: -1 });

        res.status(200).json({ workOrders });
    } catch (error) {
        console.error('Get Technician Work Orders Error:', error.message);
        res.status(500).json({ message: 'Error fetching work orders', error: error.message });
    }
};

// 4. GET SINGLE WORK ORDER
const getWorkOrder = async (req, res) => {
    try {
        const { id } = req.params;

        const workOrder = await WorkOrder.findById(id)
            .populate({
                path: 'request',
                populate: { path: 'tenant', select: 'fullName email phone propertyAddress' }
            })
            .populate('technician', 'fullName email phone')
            .populate('assignedBy', 'fullName email phone');

        if (!workOrder) {
            return res.status(404).json({ message: 'Work order not found' });
        }

        res.status(200).json({ workOrder });
    } catch (error) {
        console.error('Get Work Order Error:', error.message);
        res.status(500).json({ message: 'Error fetching work order', error: error.message });
    }
};

// 5. UPDATE WORK ORDER STATUS (Technician updates progress)
const updateWorkOrderStatus = async (req, res) => {
    try {
        const { status, comment, proof_image_url, proofImageUrl } = req.body;
        const { id } = req.params;
        const updated_by = req.user.id || req.user._id;

        const workOrder = await WorkOrder.findById(id);

        if (!workOrder) {
            return res.status(404).json({ message: 'Work order not found' });
        }

        // Update main status
        workOrder.status = status;

        // Push new update into embedded updates array (replaces work_order_updates table!)
        workOrder.updates.push({
            updatedBy: updated_by,
            statusUpdate: status,
            comment: comment || '',
            proofImageUrl: proofImageUrl || proof_image_url || '',
        });

        await workOrder.save();

        // If marked as completed, update the parent maintenance request too
        if (status.toLowerCase() === 'completed') {
            await MaintenanceRequest.findByIdAndUpdate(workOrder.request, { status: 'Completed' });
        }

        res.status(200).json({
            message: 'Work order updated successfully',
            workOrder,
        });
    } catch (error) {
        console.error('Update Work Order Error:', error.message);
        res.status(500).json({ message: 'Error updating work order', error: error.message });
    }
};

module.exports = {
    createWorkOrder,
    getLandlordWorkOrders,
    getTechnicianWorkOrders,
    getWorkOrder,
    updateWorkOrderStatus,
};