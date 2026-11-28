
const mongoose = require("mongoose");
const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");

const createServiceRequest = async (req, res) => {
  try {
    const { technicianId, description, address, scheduledAt } = req.body;

    // Validate required fields
    if (
      !technicianId ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof address !== "string" ||
      !address.trim() ||
      typeof scheduledAt !== "string" ||
      !scheduledAt.trim()
    ) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Validate technician ID
    if (!mongoose.Types.ObjectId.isValid(technicianId)) {
      return res.status(400).json({
        message: "Invalid technician ID",
      });
    }

    // Validate date format
    const dateFormat = /^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/;

    if (!dateFormat.test(scheduledAt)) {
      return res.status(400).json({
        message: "Date must be in YYYY-MM-DD HH:mm format",
      });
    }

    // Check if technician exists
    const technician = await TechnicianProfile.findById(technicianId);

    if (!technician) {
      return res.status(404).json({
        message: "Technician not found",
      });
    }

    // Check technician availability
    if (!technician.isAvailable) {
      return res.status(409).json({
        message: "Technician is not available",
      });
    }

    // Create booking request
    const request = await ServiceRequest.create({
      customerId: req.user._id,
      technicianId,
      description: description.trim(),
      address: address.trim(),
      scheduledAt,
      status: "PENDING",
    });

    return res.status(201).json({
      message: "Service request created successfully",
      request,
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

module.exports = { createServiceRequest };
