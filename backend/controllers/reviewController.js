const mongoose = require("mongoose");

const Review = require("../models/Review");
const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");
const {
  MIN_RATING,
  MAX_RATING,
  MAX_REVIEW_COMMENT_LENGTH,
} = require("../constants/reviews");
const { getRatingSummary, roundRating } = require("../utils/technicianRatings");

// Reviews listed on a technician's page. The average and count cover all reviews.
const MAX_LISTED_REVIEWS = 50;

const isValidId = (value) =>
  typeof value === "string" && mongoose.isObjectIdOrHexString(value);

const isValidRating = (value) =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= MIN_RATING &&
  value <= MAX_RATING;

// Show reviewers as "First L." so a full name is never published.
const toReviewerName = (name) => {
  const parts = typeof name === "string" ? name.trim().split(/\s+/).filter(Boolean) : [];
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) return parts[0];
  const lastInitial = Array.from(parts[parts.length - 1])[0].toUpperCase();
  return `${parts[0]} ${lastInitial}.`;
};

// A review as its author sees it.
const toOwnReview = (review) => ({
  id: review._id,
  serviceRequestId: review.serviceRequestId,
  technicianId: review.technicianId,
  rating: review.rating,
  comment: review.comment || "",
  createdAt: review.createdAt,
});

// A review as shown on a technician's page: no customer IDs or contact details.
const toPublicReview = (review) => ({
  id: review._id,
  rating: review.rating,
  comment: review.comment || "",
  createdAt: review.createdAt,
  reviewerName: toReviewerName(review.customerId && review.customerId.name),
});

// A customer reviews the technician of one of their COMPLETED requests.
// The technician comes from the request, never from the request body.
const createReview = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        success: false,
        message: "Only customers can review technicians.",
      });
    }

    const { serviceRequestId, rating, comment } = req.body || {};

    if (!isValidId(serviceRequestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID.",
      });
    }

    if (!isValidRating(rating)) {
      return res.status(400).json({
        success: false,
        message: `Rating must be a whole number from ${MIN_RATING} to ${MAX_RATING}.`,
      });
    }

    if (comment !== undefined && comment !== null && typeof comment !== "string") {
      return res.status(400).json({
        success: false,
        message: "Review comment must be a text value.",
      });
    }

    const trimmedComment = typeof comment === "string" ? comment.trim() : "";
    if (trimmedComment.length > MAX_REVIEW_COMMENT_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Review comment must be ${MAX_REVIEW_COMMENT_LENGTH} characters or fewer.`,
      });
    }

    const request = await ServiceRequest.findById(serviceRequestId).select(
      "customerId technicianId status"
    );

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    if (String(request.customerId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You can only review your own service requests.",
      });
    }

    if (request.status !== "COMPLETED") {
      return res.status(409).json({
        success: false,
        message: "You can review a technician only after the service request is completed.",
        currentStatus: request.status,
      });
    }

    let review;
    try {
      review = await Review.create({
        customerId: req.user._id,
        technicianId: request.technicianId,
        serviceRequestId,
        rating,
        comment: trimmedComment,
      });
    } catch (error) {
      // The unique serviceRequestId index rejects a second review, including
      // two simultaneous submissions.
      if (error && error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "You have already reviewed this service request.",
        });
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Thank you! Your review has been submitted.",
      review: toOwnReview(review),
    });
  } catch (error) {
    console.error("[REVIEWS][CREATE]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit your review.",
    });
  }
};

// The signed-in customer's own reviews, so the dashboard knows which
// completed requests are already reviewed.
const getMyReviews = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        success: false,
        message: "Only customers have reviews.",
      });
    }

    const reviews = await Review.find({ customerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: reviews.length,
      reviews: reviews.map(toOwnReview),
    });
  } catch (error) {
    console.error("[REVIEWS][MINE]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load your reviews.",
    });
  }
};

// A technician's rating summary and most recent reviews.
const getTechnicianReviews = async (req, res) => {
  try {
    const { technicianId } = req.params;

    if (!isValidId(technicianId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID.",
      });
    }

    const [reviews, summary] = await Promise.all([
      Review.find({ technicianId })
        .sort({ createdAt: -1, _id: -1 })
        .limit(MAX_LISTED_REVIEWS)
        .populate({ path: "customerId", select: "name" })
        .lean(),
      getRatingSummary(technicianId),
    ]);

    return res.status(200).json({
      success: true,
      averageRating: summary.averageRating,
      reviewCount: summary.reviewCount,
      reviews: reviews.map(toPublicReview),
    });
  } catch (error) {
    console.error("[REVIEWS][TECHNICIAN_LIST]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load reviews for this technician.",
    });
  }
};

// The signed-in technician's rating summary and all reviews they received.
// Each review includes its serviceRequestId so the technician dashboard can
// show it on the matching request.
const getReceivedReviews = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "TECHNICIAN") {
      return res.status(403).json({
        success: false,
        message: "Only technicians can view received reviews.",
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

    const reviews = await Review.find({ technicianId: technicianProfile._id })
      .sort({ createdAt: -1, _id: -1 })
      .populate({ path: "customerId", select: "name" })
      .lean();

    const reviewCount = reviews.length;
    const ratingTotal = reviews.reduce((total, review) => total + review.rating, 0);

    return res.status(200).json({
      success: true,
      averageRating: reviewCount ? roundRating(ratingTotal / reviewCount) : null,
      reviewCount,
      reviews: reviews.map((review) => ({
        ...toPublicReview(review),
        serviceRequestId: review.serviceRequestId,
      })),
    });
  } catch (error) {
    console.error("[REVIEWS][RECEIVED]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load your reviews.",
    });
  }
};

module.exports = {
  createReview,
  getMyReviews,
  getTechnicianReviews,
  getReceivedReviews,
  toReviewerName,
};
