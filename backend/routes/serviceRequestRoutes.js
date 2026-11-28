
const express = require("express");

const {
  createServiceRequest,
} = require("../controllers/serviceRequestController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.post(
  "/",
  protect,
  authorizeRoles("CUSTOMER"),
  createServiceRequest
);

module.exports = router;
