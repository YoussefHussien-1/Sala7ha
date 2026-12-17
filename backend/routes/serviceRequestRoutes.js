const express = require("express");
const router = express.Router();

const {
  getCustomerRequests,
  getTechnicianRequests,
  updateRequestStatus,
  cancelServiceRequest,
  createServiceRequest,
} = require("../controllers/serviceRequestController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");
const {
  serviceRequestRateLimiter,
} = require("../middleware/serviceRequestRateLimiter");

// Read-only dashboard routes require authentication.
router.get(
  "/customer",
  protect,
  authorizeRoles("CUSTOMER"),
  getCustomerRequests
);

router.get(
  "/technician",
  protect,
  authorizeRoles("TECHNICIAN"),
  getTechnicianRequests
);

// Apply rate limiting before authentication and database access on mutations.
router.patch(
  "/:id/status",
  serviceRequestRateLimiter,
  protect,
  authorizeRoles("TECHNICIAN"),
  updateRequestStatus
);

router.patch(
  "/:id/cancel",
  serviceRequestRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  cancelServiceRequest
);

router.post(
  "/",
  serviceRequestRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  createServiceRequest
);

module.exports = router;
