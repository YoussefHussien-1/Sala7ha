const express = require("express");

const router = express.Router();

const {
  registerUser,
  loginUser,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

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

module.exports = router;