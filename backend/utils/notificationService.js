const Notification = require("../models/Notification");

const createNotification = async ({
  recipientId,
  title,
  message,
  requestId,
}) => {
  return await Notification.create({
    recipientId,
    title,
    message,
    requestId,
    isRead: false,
  });
};

module.exports = {
  createNotification,
};
