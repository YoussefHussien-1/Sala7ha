
const express = require("express");
const mongoose = require("mongoose");
const TechnicianProfile = require("../models/TechnicianProfile");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        message: "Invalid technician ID",
      });
    }

    const technician = await TechnicianProfile
      .findById(id)
      .populate("userId", "name phone area");

    if (!technician || !technician.userId) {
      return res.status(404).json({
        message: "Technician not found",
      });
    }

    return res.status(200).json({ technician });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
});

module.exports = router;
