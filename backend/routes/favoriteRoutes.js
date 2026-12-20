const express = require("express");
const router = express.Router();

const {
  getFavorites,
  addFavorite,
  removeFavorite,
} = require("../controllers/favoriteController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");
const {
  favoriteRateLimiter,
} = require("../middleware/favoriteRateLimiter");

// Apply rate limiting before authentication and database access.
router.get(
  "/",
  favoriteRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  getFavorites
);

router.post(
  "/",
  favoriteRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  addFavorite
);

router.delete(
  "/:technicianId",
  favoriteRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  removeFavorite
);

module.exports = router;
