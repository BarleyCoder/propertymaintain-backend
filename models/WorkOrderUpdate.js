const mongoose = require('mongoose');

const workOrderUpdateSchema = new mongoose.Schema({
    workOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkOrder', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    statusUpdate: { type: String, required: true, trim: true },
    comment: { type: String, trim: true },
    proofImageUrl: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('WorkOrderUpdate', workOrderUpdateSchema);
