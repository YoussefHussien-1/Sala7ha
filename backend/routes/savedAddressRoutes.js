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

// Protect all saved address routes
router.use(protect, authorizeRoles("CUSTOMER"));

// Get all saved addresses
router.get("/", getSavedAddresses);

// Add a new saved address
router.post("/", createSavedAddress);

// Update a saved address
router.put("/:id", updateSavedAddress);

// Delete a saved address
router.delete("/:id", deleteSavedAddress);

// Set default address
router.patch("/:id/default", setDefaultSavedAddress);

module.exports = router;