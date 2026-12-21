const express = require("express");
const router = express.Router();

const {
  getSavedAddresses,
  createSavedAddress,
  updateSavedAddress,
  deleteSavedAddress,
  setDefaultSavedAddress,
} = require("../controllers/savedAddressController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  savedAddressReadRateLimiter,
  savedAddressWriteRateLimiter,
} = require("../middleware/savedAddressRateLimiter");

// Get all saved addresses
router.get(
  "/",
  savedAddressReadRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  getSavedAddresses
);

// Add a new saved address
router.post(
  "/",
  savedAddressWriteRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  createSavedAddress
);

// Update a saved address
router.put(
  "/:id",
  savedAddressWriteRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  updateSavedAddress
);

// Delete a saved address
router.delete(
  "/:id",
  savedAddressWriteRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  deleteSavedAddress
);

// Set default address
router.patch(
  "/:id/default",
  savedAddressWriteRateLimiter,
  protect,
  authorizeRoles("CUSTOMER"),
  setDefaultSavedAddress
);

module.exports = router;
