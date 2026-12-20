const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  title: {
    type: String,
    required: true,
    trim: true,
  },

  message: {
    type: String,
    required: true,
    trim: true,
  },

  requestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ServiceRequest",
    required: true,
  },

  eventType: {
    type: String,
    enum: [
      "NEW_REQUEST",
      "ACCEPTED",
      "REJECTED",
      "IN_PROGRESS",
      "COMPLETED",
      "CANCELLED",
    ],
  },

  isRead: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

notificationSchema.index({
  recipientId: 1,
  createdAt: -1,
});

notificationSchema.index({
  recipientId: 1,
  isRead: 1,
});

notificationSchema.index(
  {
    recipientId: 1,
    requestId: 1,
    eventType: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      eventType: { $exists: true },
    },
  }
);

module.exports = mongoose.model(
  "Notification",
  notificationSchema
);