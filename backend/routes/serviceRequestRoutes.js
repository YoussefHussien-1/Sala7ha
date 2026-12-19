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

// Apply rate limiting before authentication and database access on all service request routes.
router.get(
  "/customer",
  serviceRequestRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  getCustomerRequests
);

router.get(
  "/technician",
  serviceRequestRateLimiter,
  protect,
  authorizeRoles("TECHNICIAN"),
  getTechnicianRequests
);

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
