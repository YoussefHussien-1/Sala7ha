const express = require("express");
const router = express.Router();

const {
  createReview,
  getMyReviews,
  getTechnicianReviews,
  getReceivedReviews,
} = require("../controllers/reviewController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");
const {
  reviewSubmissionRateLimiter,
  reviewReadRateLimiter,
} = require("../middleware/reviewRateLimiter");

// Apply rate limiting before authentication and database access.
router.post(
  "/",
  reviewSubmissionRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  createReview
);

router.get(
  "/mine",
  reviewReadRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  getMyReviews
);

router.get(
  "/received",
  reviewReadRateLimiter,
  protect,
  authorizeRoles("TECHNICIAN"),
  getReceivedReviews
);

// Any signed-in user can read reviews, like the technician details page.
router.get(
  "/technician/:technicianId",
  reviewReadRateLimiter,
  protect,
  getTechnicianReviews
);

module.exports = router;
