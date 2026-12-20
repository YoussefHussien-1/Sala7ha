const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const {
  getCustomerStatistics,
  getTechnicianStatistics,
} = require("../controllers/dashboardController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const dashboardRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to all dashboard routes (before auth to protect auth/DB work)
router.use(dashboardRateLimiter);

// Require authentication for all dashboard routes
router.use(protect);

// Customer statistics
router.get(
  "/customer",
  authorizeRoles("CUSTOMER"),
  getCustomerStatistics
);

// Technician statistics
router.get(
  "/technician",
  authorizeRoles("TECHNICIAN"),
  getTechnicianStatistics
);

module.exports = router;
