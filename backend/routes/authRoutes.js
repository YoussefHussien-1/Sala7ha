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
  registerRateLimiter,
  loginRateLimiter,
  accountUpdateRateLimiter,
} = require("../middleware/authRateLimiter");

// Register
router.post("/register", registerRateLimiter, registerUser);

// Login
router.post("/login", loginRateLimiter, loginUser);

// Get Current User
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    user: req.user,
  });
});

// Update Current Customer Account
router.put(
  "/me",
  accountUpdateRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  updateCustomerAccount
);

module.exports = router;
