
const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");

const createServiceRequest = async (req, res) => {
  try {
    // Check authentication
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        message: "You must log in first",
      });
    }

    // Check customer role
    if (req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        message: "Only customers can book services",
      });
    }

    const {
      technicianId,
      description,
      address,
      scheduledAt,
    } = req.body || {};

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
    if (
      typeof technicianId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(technicianId)
    ) {
      return res.status(400).json({
        message: "Invalid technician ID",
      });
    }

    // Validate date format
    const dateFormat =
      /^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/;

    if (!dateFormat.test(scheduledAt)) {
      return res.status(400).json({
        message: "Date must be in YYYY-MM-DD HH:mm format",
      });
    }

    // Validate actual date
    const bookingDate = new Date(
      scheduledAt.replace(" ", "T")
    );

    const [year, month, day] = scheduledAt
      .split(" ")[0]
      .split("-")
      .map(Number);

    if (
      Number.isNaN(bookingDate.getTime()) ||
      bookingDate.getFullYear() !== year ||
      bookingDate.getMonth() + 1 !== month ||
      bookingDate.getDate() !== day
    ) {
      return res.status(400).json({
        message: "Invalid booking date",
      });
    }

    // Prevent booking in the past
    if (bookingDate <= new Date()) {
      return res.status(400).json({
        message: "Booking date must be in the future",
      });
    }

    // Check if technician exists
    const technician = await TechnicianProfile.findById(
      technicianId
    );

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

    // Create service request
    const request = await ServiceRequest.create({
      customerId: req.user._id,
      technicianId: technician._id,
      description: description.trim(),
      address: address.trim(),
      scheduledAt,
      status: "PENDING",
    });

    // Return successful response
    return res.status(201).json({
      message: "Service request created successfully",
      request,
    });

  } catch (error) {
    console.error("Create service request error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

module.exports = { createServiceRequest };
