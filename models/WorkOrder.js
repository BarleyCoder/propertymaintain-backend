const mongoose = require("mongoose");

const workOrderSchema = new mongoose.Schema(
      {
            request: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: "MaintenanceRequest",
                  required: true,
            },
            technician: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: "User",
                  required: true,
            },
            assignedBy: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: "User",
                  required: true,
            },
            status: {
                  type: String,
                  enum: ["Assigned", "In Progress", "Completed", "On Hold"],
                  default: "Assigned",
            },
            estimatedCost: {
                  type: Number,
                  default: 0,
            },
            actualCost: {
                  type: Number,
                  default: 0,
            },
            instructions: {
                  type: String,
            },
            completionNotes: {
                  type: String,
            },
            scheduledDate: {
                  type: Date,
            },
            completedAt: {
                  type: Date,
            },
      },
      { timestamps: true },
);

module.exports = mongoose.model("WorkOrder", workOrderSchema);
