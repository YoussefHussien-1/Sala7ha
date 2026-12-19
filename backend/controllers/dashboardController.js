const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");

// Shared Dashboard Statistics
const calculateStatistics = async (filter) => {
  const [
    total,
    pending,
    accepted,
    inProgress,
    completed,
    rejected,
    cancelled,
  ] = await Promise.all([
    ServiceRequest.countDocuments(filter),
    ServiceRequest.countDocuments({ ...filter, status: "PENDING" }),
    ServiceRequest.countDocuments({ ...filter, status: "ACCEPTED" }),
    ServiceRequest.countDocuments({ ...filter, status: "IN_PROGRESS" }),
    ServiceRequest.countDocuments({ ...filter, status: "COMPLETED" }),
    ServiceRequest.countDocuments({ ...filter, status: "REJECTED" }),
    ServiceRequest.countDocuments({ ...filter, status: "CANCELLED" }),
  ]);

  return {
    total,
    pending,
    accepted,
    inProgress,
    completed,
    rejected,
    cancelled,
  };
};

// Customer Dashboard Statistics
const getCustomerStatistics = async (req, res) => {
  try {
    if (req.user?.role !== "CUSTOMER") {
      return res.status(403).json({
        message: "Only customers can access these statistics",
      });
    }

    const statistics = await calculateStatistics({
      customerId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      statistics,
    });
  } catch (error) {
    console.error("[DASHBOARD][CUSTOMER]", error);

    return res.status(500).json({
      message: "Failed to retrieve customer statistics",
    });
  }
};

// Technician Dashboard Statistics
const getTechnicianStatistics = async (req, res) => {
  try {
    if (req.user?.role !== "TECHNICIAN") {
      return res.status(403).json({
        message: "Only technicians can access these statistics",
      });
    }

    const technician = await TechnicianProfile.findOne({
      userId: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        message: "Technician profile not found",
      });
    }

    const statistics = await calculateStatistics({
      technicianId: technician._id,
    });

    return res.status(200).json({
      success: true,
      statistics,
    });
  } catch (error) {
    console.error("[DASHBOARD][TECHNICIAN]", error);

    return res.status(500).json({
      message: "Failed to retrieve technician statistics",
    });
  }
};

module.exports = {
  getCustomerStatistics,
  getTechnicianStatistics,
};
