
const express = require("express");
const router = express.Router();

const {
  getTechnicianProfile,
  updateTechnicianProfile,
  updateAvailability,
  addTechnicianService,
  updateTechnicianService,
  deleteTechnicianService,
} = require("../controllers/technicianController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");
const {
  technicianServiceRateLimiter,
} = require("../middleware/technicianServiceRateLimiter");

// Apply throttling before authentication so abusive mutation traffic is
// rejected before JWT verification or any database lookup.
router.post("/services", technicianServiceRateLimiter, protect, authorizeRoles("TECHNICIAN"), addTechnicianService);
router.put("/services/:serviceId", technicianServiceRateLimiter, protect, authorizeRoles("TECHNICIAN"), updateTechnicianService);
router.delete("/services/:serviceId", technicianServiceRateLimiter, protect, authorizeRoles("TECHNICIAN"), deleteTechnicianService);

// Other technician routes remain authenticated and role-restricted.
router.use(protect, authorizeRoles("TECHNICIAN"));

router.get("/profile", getTechnicianProfile);

router.put("/profile", updateTechnicianProfile);

router.patch("/availability", updateAvailability);

module.exports = router;
