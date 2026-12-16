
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

// All routes require an authenticated technician
router.use(protect, authorizeRoles("TECHNICIAN"));

router.get("/profile", getTechnicianProfile);

router.put("/profile", updateTechnicianProfile);

router.patch("/availability", updateAvailability);

router.post("/services", addTechnicianService);
router.put("/services/:serviceId", updateTechnicianService);
router.delete("/services/:serviceId", deleteTechnicianService);

module.exports = router;
