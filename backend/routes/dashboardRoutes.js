const express = require("express");
const router = express.Router();

const {
  getCustomerStatistics,
  getTechnicianStatistics,
} = require("../controllers/dashboardController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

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
