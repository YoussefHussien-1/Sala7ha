const express = require("express");

const {
  getNotifications,
  getUnreadCount,
  markAsRead,
} = require("../controllers/notificationController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  notificationRateLimiter,
} = require("../middleware/notificationRateLimiter");

const router = express.Router();

router.get(
  "/",
  notificationRateLimiter,
  protect,
  authorizeRoles("CUSTOMER", "TECHNICIAN"),
  getNotifications
);

router.get(
  "/unread-count",
  notificationRateLimiter,
  protect,
  authorizeRoles("CUSTOMER", "TECHNICIAN"),
  getUnreadCount
);

router.patch(
  "/:id/read",
  notificationRateLimiter,
  protect,
  authorizeRoles("CUSTOMER", "TECHNICIAN"),
  markAsRead
);

module.exports = router;
