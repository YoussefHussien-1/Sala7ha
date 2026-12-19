const mongoose = require("mongoose");
const { SERVICE_REQUEST_STATUSES } = require("../utils/serviceRequestLifecycle");

const serviceRequestSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  technicianId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "TechnicianProfile",
    required: true,
  },

  description: {
    type: String,
    required: true,
    trim: true,
  },

  address: {
    type: String,
    required: true,
    trim: true,
  },

  scheduledAt: {
    type: String,
    required: true,
    trim: true,
    match: [
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/,
      "Date must follow YYYY-MM-DD HH:mm format",
    ],
  },

  status: {
    type: String,
    enum: SERVICE_REQUEST_STATUSES,
    default: "PENDING",
  },

  // Lifecycle timestamps are set by the backend when a transition succeeds.
  acceptedAt: { type: Date, default: null },
  rejectedAt: { type: Date, default: null },
  startedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null },
  cancellationReason: {
    type: String,
    trim: true,
    maxlength: 500,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("ServiceRequest", serviceRequestSchema);
