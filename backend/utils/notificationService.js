const Notification = require("../models/Notification");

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

  try {
    return await Notification.create({
      recipientId,
      title,
      message,
      requestId,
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
        recipientId,
        requestId,
        eventType,
      });
    }

    throw error;
  }
};

module.exports = {
  createNotification,
};
