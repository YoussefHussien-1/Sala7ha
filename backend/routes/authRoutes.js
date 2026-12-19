const express = require("express");

const router = express.Router();

const {
  updateCustomerAccount,
} = require("../controllers/customerAccountController");

const {
  registerUser,
  loginUser,
} = require("../controllers/authController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  registerLimiter,
  loginLimiter,
} = require("../middleware/rateLimiters");

// Registration
router.post(
  "/register",
  registerLimiter,
  registerUser
);

// Login
router.post(
  "/login",
  loginLimiter,
  loginUser
);

// Get Current User
router.get("/me", protect, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

// Update Current Customer Account
router.put(
  "/me",
  protect,
  authorizeRoles("CUSTOMER"),
  updateCustomerAccount
);

module.exports = router;