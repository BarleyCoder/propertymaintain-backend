const Review = require('../models/Review');
const WorkOrder = require('../models/WorkOrder');
const TechnicianProfile = require('../models/TechnicianProfile');

const createReview = async (req, res) => {
    try {
        const tenantId = req.user.id;
        const { work_order_id, rating, comment } = req.body;

        if (!work_order_id || !rating) {
            return res.status(400).json({ message: 'Work order and rating are required' });
        }

        const workOrder = await WorkOrder.findById(work_order_id);
        if (!workOrder) return res.status(404).json({ message: 'Work order not found' });

        const review = await Review.create({
            workOrderId: workOrder._id,
            tenantId,
            rating: Number(rating),
            comment: comment?.trim()
        });

        const technicianProfile = await TechnicianProfile.findOne({ userId: workOrder.technicianId });
        if (technicianProfile) {
            const reviews = await Review.find({ workOrderId: { $in: await WorkOrder.find({ technicianId: workOrder.technicianId }).distinct('_id') } });
            const averageRating = reviews.reduce((total, rev) => total + rev.rating, 0) / Math.max(reviews.length, 1);
            technicianProfile.averageRating = averageRating;
            await technicianProfile.save();
        }

        res.status(201).json({ message: 'Review submitted successfully', review });
    } catch (err) {
        console.error('Create review error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getLandlordReviews = async (req, res) => {
    try {
        const landlordId = req.user.id;
        const workOrders = await WorkOrder.find({ assignedBy: landlordId }).distinct('_id');
        const reviews = await Review.find({ workOrderId: { $in: workOrders } })
            .populate('tenantId', 'full_name email')
            .populate({ path: 'workOrderId', populate: { path: 'requestId', select: 'category priority' } })
            .sort({ createdAt: -1 });
        res.status(200).json({ reviews });
    } catch (err) {
        console.error('Get landlord reviews error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

const getReview = async (req, res) => {
    try {
        const { id } = req.params;
        const review = await Review.findById(id)
            .populate('tenantId', 'full_name email')
            .populate({ path: 'workOrderId', populate: { path: 'requestId', select: 'category priority' } });
        if (!review) return res.status(404).json({ message: 'Review not found' });
        res.status(200).json({ review });
    } catch (err) {
        console.error('Get review error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

module.exports = { createReview, getLandlordReviews, getReview };
