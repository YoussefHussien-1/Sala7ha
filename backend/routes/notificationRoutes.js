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

router.use(
  protect,
  authorizeRoles("CUSTOMER", "TECHNICIAN"),
  notificationRateLimiter
);

router.get("/", getNotifications);

router.get("/unread-count", getUnreadCount);

router.patch("/:id/read", markAsRead);

module.exports = router;
