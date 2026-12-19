const mongoose = require("mongoose");
const {
  MIN_RATING,
  MAX_RATING,
  MAX_REVIEW_COMMENT_LENGTH,
} = require("../constants/reviews");

// A customer's review of the technician who completed one of their requests.
const reviewSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    technicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TechnicianProfile",
      required: true,
    },

    serviceRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceRequest",
      required: true,
    },

    rating: {
      type: Number,
      required: true,
      min: MIN_RATING,
      max: MAX_RATING,
      validate: {
        validator: Number.isInteger,
        message: `Rating must be a whole number from ${MIN_RATING} to ${MAX_RATING}.`,
      },
    },

    comment: {
      type: String,
      trim: true,
      maxlength: MAX_REVIEW_COMMENT_LENGTH,
      default: "",
    },
  },
  { timestamps: true }
);

// One review per service request, enforced by the database.
reviewSchema.index({ serviceRequestId: 1 }, { unique: true });

// Listing and averaging a technician's reviews.
reviewSchema.index({ technicianId: 1, createdAt: -1 });

// Listing a customer's own reviews.
reviewSchema.index({ customerId: 1 });

module.exports = mongoose.model("Review", reviewSchema);
