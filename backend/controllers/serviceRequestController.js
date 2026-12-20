const mongoose = require("mongoose");
const {
  createNotification,
} = require("../utils/notificationService");

const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");
const {
  getTechnicianTransition,
} = require("../utils/serviceRequestLifecycle");

const CANCELLABLE_STATUSES = ["PENDING", "ACCEPTED"];
const MAX_CANCELLATION_REASON_LENGTH = 500;

// Return all requests created by the currently authenticated customer.
const getCustomerRequests = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({
      customerId: req.user._id,
    })
      .populate({
        path: "technicianId",
        select: "userId specialty experienceYears",
        populate: {
          path: "userId",
          select: "name email phone area",
        },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("[SERVICE_REQUESTS][CUSTOMER_LIST]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your service requests.",
    });
  }
};

// Return requests assigned to the currently authenticated technician.
// ServiceRequest.technicianId references TechnicianProfile, not User.
const getTechnicianRequests = async (req, res) => {
  try {
    const technicianProfile = await TechnicianProfile.findOne({
      userId: req.user._id,
    }).select("_id");

    if (!technicianProfile) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const requests = await ServiceRequest.find({
      technicianId: technicianProfile._id,
    })
      .populate({
        path: "customerId",
        select: "name email phone area",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("[SERVICE_REQUESTS][TECHNICIAN_LIST]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve incoming service requests.",
    });
  }
};

// A technician may move an assigned request through the allowed lifecycle.
const updateRequestStatus = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "TECHNICIAN") {
      return res.status(403).json({
        success: false,
        message: "Only technicians can update request progress.",
      });
    }

    const requestId = req.params.id;
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID.",
      });
    }

    const { status } = req.body || {};
    const transition = getTechnicianTransition(status);
    if (!transition) {
      return res.status(400).json({
        success: false,
        message: "Status must be ACCEPTED, REJECTED, IN_PROGRESS, or COMPLETED.",
      });
    }

    const technicianProfile = await TechnicianProfile.findOne({
      userId: req.user._id,
    }).select("_id");

    if (!technicianProfile) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    // The expected current status is part of the update filter. This makes
    // the transition atomic and prevents simultaneous actions from skipping it.
    const updatedRequest = await ServiceRequest.findOneAndUpdate(
      {
        _id: requestId,
        technicianId: technicianProfile._id,
        status: transition.from,
      },
      {
        $set: {
          status,
          [transition.timestampField]: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate({
        path: "customerId",
        select: "name email phone area",
      })
      .populate({
        path: "technicianId",
        select: "userId specialty experienceYears",
        populate: {
          path: "userId",
          select: "name email phone area",
        },
      });

    if (updatedRequest) {
      const notificationMessages = {
  ACCEPTED: "Your service request has been accepted.",
  REJECTED: "Your service request has been rejected.",
  IN_PROGRESS: "Your service is now in progress.",
  COMPLETED: "Your service has been completed.",
};

try {
  await createNotification({
    recipientId: updatedRequest.customerId._id,
    eventType: status,
    title: "Service Request Update",
    message: notificationMessages[status],
    requestId: updatedRequest._id,
  });

  if (["IN_PROGRESS", "COMPLETED"].includes(status)) {
    await createNotification({
      recipientId: req.user._id,
      eventType: status,
      title: "Service Progress Update",
      message: notificationMessages[status],
      requestId: updatedRequest._id,
    });
  }
} catch (notificationError) {
  console.error("[NOTIFICATION][STATUS]", notificationError);
}
      return res.status(200).json({
        success: true,
        message: `Request moved to ${status.replace("_", " ").toLowerCase()} successfully.`,
        request: updatedRequest,
      });
    }

    // Explain a failed update without exposing another technician's request.
    const existingRequest = await ServiceRequest.findById(requestId).select(
      "technicianId status"
    );

    if (!existingRequest) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    if (
      !existingRequest.technicianId ||
      !existingRequest.technicianId.equals(technicianProfile._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this service request.",
      });
    }

    return res.status(409).json({
      success: false,
      message: `This request cannot move from ${existingRequest.status} to ${status}.`,
      currentStatus: existingRequest.status,
    });
  } catch (error) {
    console.error("[SERVICE_REQUESTS][UPDATE_STATUS]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update the service request status.",
    });
  }
};

// A customer may cancel only their own request while it is PENDING or ACCEPTED.
// The owner and current status are re-checked atomically in the update filter.
const cancelServiceRequest = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        success: false,
        message: "Only customers can cancel service requests.",
      });
    }

    const requestId = req.params.id;
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID.",
      });
    }

    const body = req.body || {};
    if (
      body.reason !== undefined &&
      body.reason !== null &&
      typeof body.reason !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Cancellation reason must be a text value.",
      });
    }

    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length > MAX_CANCELLATION_REASON_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Cancellation reason must be ${MAX_CANCELLATION_REASON_LENGTH} characters or fewer.`,
      });
    }

    const updatedRequest = await ServiceRequest.findOneAndUpdate(
      {
        _id: requestId,
        customerId: req.user._id,
        status: { $in: CANCELLABLE_STATUSES },
      },
      {
        $set: {
          status: "CANCELLED",
          cancelledAt: new Date(),
          cancellationReason: reason || null,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate({
      path: "technicianId",
      select: "userId specialty experienceYears",
      populate: {
        path: "userId",
        select: "name email phone area",
      },
    });

    if (updatedRequest) {
      try {
        const technicianUser = updatedRequest.technicianId?.userId;
        const recipientId = technicianUser?._id || technicianUser;

        if (recipientId) {
          await createNotification({
            recipientId,
            eventType: "CANCELLED",
            title: "Service Request Cancelled",
            message: "A customer has cancelled their service request.",
            requestId: updatedRequest._id,
          });
        }
      } catch (notificationError) {
        console.error("[NOTIFICATION][CANCEL]", notificationError);
      }

      return res.status(200).json({
        success: true,
        message: "Service request cancelled successfully.",
        request: updatedRequest,
      });
    }

    // Resolve the failed atomic update to return a useful error without
    // revealing details about a request owned by a different customer.
    const existingRequest = await ServiceRequest.findById(requestId).select(
      "customerId status"
    );

    if (!existingRequest) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    if (String(existingRequest.customerId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to cancel this service request.",
      });
    }

    return res.status(409).json({
      success: false,
      message: `This request cannot be cancelled while its status is ${existingRequest.status}. Cancellation is allowed only before work starts.`,
      currentStatus: existingRequest.status,
    });
  } catch (error) {
    console.error("[SERVICE_REQUESTS][CANCEL]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel the service request.",
    });
  }
};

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

    try {
  await createNotification({
    recipientId: technician.userId,
    eventType: "NEW_REQUEST",
    title: "New Service Request",
    message: "You have received a new service request.",
    requestId: request._id,
  });
} catch (notificationError) {
  console.error("[NOTIFICATION][CREATE]", notificationError);
}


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

module.exports = {
  getCustomerRequests,
  getTechnicianRequests,
  updateRequestStatus,
  cancelServiceRequest,
  createServiceRequest,
};
