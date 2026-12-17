const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// Get current user's notifications
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      recipientId: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    console.error("[NOTIFICATIONS][LIST]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications.",
    });
  }
};

// Get unread notifications count
const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      recipientId: req.user._id,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    console.error("[NOTIFICATIONS][COUNT]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve unread count.",
    });
  }
};

// Mark a notification as read
const markAsRead = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipientId: req.user._id,
      },
      {
        $set: { isRead: true },
      },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      notification,
    });
  } catch (error) {
    console.error("[NOTIFICATIONS][MARK_READ]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
};
