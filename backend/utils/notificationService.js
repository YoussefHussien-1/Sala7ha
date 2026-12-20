const mongoose = require("mongoose");
const Notification = require("../models/Notification");

const allowedEvents = [
  "NEW_REQUEST",
  "ACCEPTED",
  "REJECTED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const createNotification = async ({
  recipientId,
  title,
  message,
  requestId,
  eventType,
}) => {
  if (!eventType) {
    throw new Error("Notification eventType is required");
  }

  if (
    typeof eventType !== "string" ||
    !allowedEvents.includes(eventType)
  ) {
    throw new Error("Invalid notification eventType");
  }

  if (!mongoose.isObjectIdOrHexString(recipientId)) {
    throw new Error("Invalid recipientId");
  }

  if (!mongoose.isObjectIdOrHexString(requestId)) {
    throw new Error("Invalid requestId");
  }

  const safeRecipientId = new mongoose.Types.ObjectId(
    recipientId
  );

  const safeRequestId = new mongoose.Types.ObjectId(
    requestId
  );

  try {
    return await Notification.create({
      recipientId: safeRecipientId,
      title,
      message,
      requestId: safeRequestId,
      eventType,
      isRead: false,
    });
  } catch (error) {
    if (
      error.code === 11000 &&
      error.keyPattern?.recipientId &&
      error.keyPattern?.requestId &&
      error.keyPattern?.eventType
    ) {
      return await Notification.findOne({
        recipientId: { $eq: safeRecipientId },
        requestId: { $eq: safeRequestId },
        eventType: { $eq: eventType },
      });
    }

    throw error;
  }
};

module.exports = {
  createNotification,
};
