const Review = require('../models/Review');
const WorkOrder = require('../models/WorkOrder'); // Ensure you have/create this model
const { createNotification } = require('./notificationController');

// 1. CREATE REVIEW (Tenant reviews completed work order)
const createReview = async (req, res) => {
      try {
            const { work_order_id, workOrderId, rating, comment } = req.body;
            const tenant_id = req.user.id || req.user._id;
            const targetWorkOrderId = workOrderId || work_order_id;

            if (!targetWorkOrderId || !rating) {
                  return res.status(400).json({ message: 'Work Order ID and rating are required' });
            }

            // Check if work order exists and is completed
            const workOrder = await WorkOrder.findById(targetWorkOrderId);
            if (!workOrder) {
                  return res.status(404).json({ message: 'Work order not found' });
            }

            if (workOrder.status !== 'completed' && workOrder.status !== 'Completed') {
                  return res.status(400).json({ message: 'Work order is not completed yet' });
            }

            // Check if review already exists
            const existingReview = await Review.findOne({ workOrder: targetWorkOrderId });
            if (existingReview) {
                  return res.status(400).json({ message: 'Review already exists for this work order' });
            }

            // Create the review
            const review = await Review.create({
                  workOrder: targetWorkOrderId,
                  tenant: tenant_id,
                  rating: Number(rating),
                  comment,
            });

            // Notify the landlord (assignedBy field in WorkOrder)
            const landlordId = workOrder.assignedBy || workOrder.assigned_by;
            if (landlordId && typeof createNotification === 'function') {
                  await createNotification(
                        landlordId,
                        `A tenant has left a ${rating}-star review for a completed work order.`
                  );
            }

            res.status(201).json({
                  message: 'Review submitted successfully',
                  reviewId: review._id,
                  review,
            });
      } catch (error) {
            console.error('Create Review Error:', error.message);
            res.status(500).json({ message: 'Error creating review', error: error.message });
      }
};

// 2. GET ALL REVIEWS FOR A LANDLORD
const getLandlordReviews = async (req, res) => {
      try {
            const landlord_id = req.user.id || req.user._id;

            // Find all work orders assigned/created by this landlord
            const landlordWorkOrders = await WorkOrder.find({
                  $or: [{ assignedBy: landlord_id }, { assigned_by: landlord_id }]
            }).select('_id');

            const workOrderIds = landlordWorkOrders.map((wo) => wo._id);

            // Fetch reviews linked to those work orders and populate tenant + work order details
            const reviews = await Review.find({ workOrder: { $in: workOrderIds } })
                  .populate('tenant', 'fullName email phone')
                  .populate({
                        path: 'workOrder',
                        select: 'title description status',
                  })
                  .sort({ createdAt: -1 });

            res.status(200).json({ reviews });
      } catch (error) {
            console.error('Get Landlord Reviews Error:', error.message);
            res.status(500).json({ message: 'Error fetching reviews', error: error.message });
      }
};

// 3. GET SINGLE REVIEW BY ID
const getReview = async (req, res) => {
      try {
            const { id } = req.params;

            const review = await Review.findById(id)
                  .populate('tenant', 'fullName email phone')
                  .populate('workOrder');

            if (!review) {
                  return res.status(404).json({ message: 'Review not found' });
            }

            res.status(200).json({ review });
      } catch (error) {
            console.error('Get Review Error:', error.message);
            res.status(500).json({ message: 'Error fetching review', error: error.message });
      }
};

module.exports = { createReview, getLandlordReviews, getReview };