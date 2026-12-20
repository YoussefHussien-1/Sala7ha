const mongoose = require("mongoose");
const Review = require("../models/Review");

const EMPTY_RATING_SUMMARY = Object.freeze({ averageRating: null, reviewCount: 0 });

// One decimal place, e.g. 4.333 -> 4.3.
const roundRating = (value) => Math.round(value * 10) / 10;

// Average rating and review count per technician profile, in one query.
// Returns a Map keyed by technician ID string; technicians with no reviews
// are not in the Map.
const getRatingSummaries = async (technicianIds) => {
  // aggregate() does not cast values like find() does, so convert to ObjectIds.
  const ids = [...new Set(technicianIds.map(String))]
    .filter((id) => mongoose.isObjectIdOrHexString(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  if (ids.length === 0) return new Map();

  const rows = await Review.aggregate([
    { $match: { technicianId: { $in: ids } } },
    {
      $group: {
        _id: "$technicianId",
        averageRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  return new Map(
    rows.map((row) => [
      String(row._id),
      { averageRating: roundRating(row.averageRating), reviewCount: row.reviewCount },
    ])
  );
};

// Rating summary for one technician; { averageRating: null, reviewCount: 0 } if unreviewed.
const getRatingSummary = async (technicianId) => {
  const summaries = await getRatingSummaries([technicianId]);
  return summaries.get(String(technicianId)) || { ...EMPTY_RATING_SUMMARY };
};

// Add averageRating and reviewCount to technician summaries that have an `id`.
const withRatingSummaries = async (technicians) => {
  const summaries = await getRatingSummaries(technicians.map((technician) => technician.id));

  return technicians.map((technician) => ({
    ...technician,
    ...(summaries.get(String(technician.id)) || EMPTY_RATING_SUMMARY),
  }));
};

module.exports = {
  EMPTY_RATING_SUMMARY,
  roundRating,
  getRatingSummaries,
  getRatingSummary,
  withRatingSummaries,
};
