const mongoose = require("mongoose");

const Favorite = require("../models/Favorite");
const TechnicianProfile = require("../models/TechnicianProfile");
const { toTechnicianSummary } = require("../utils/technicianSummary");

// Profile fields needed to build the shared technician card summary.
const TECHNICIAN_SUMMARY_FIELDS = "userId specialty experienceYears bio services isAvailable";
const TECHNICIAN_USER_FIELDS = "name area";

const isValidTechnicianId = (value) =>
  typeof value === "string" && mongoose.isObjectIdOrHexString(value);

const toFavoriteResponse = (favorite, technicianProfile) => ({
  id: favorite._id,
  technicianId: technicianProfile._id,
  createdAt: favorite.createdAt,
  technician: toTechnicianSummary(technicianProfile),
});

// The routes already restrict favorites to customers. This repeats the check
// so the controller stays safe if it is ever mounted elsewhere.
const rejectNonCustomer = (req, res) => {
  if (req.user && req.user.role === "CUSTOMER") return false;

  res.status(403).json({
    success: false,
    message: "Only customers can manage favorite technicians.",
  });
  return true;
};

// Return the signed-in customer's saved technicians, newest first.
// The owner always comes from the token, never from the request.
const getFavorites = async (req, res) => {
  try {
    if (rejectNonCustomer(req, res)) return;

    const favorites = await Favorite.find({ customerId: req.user._id })
      .sort({ createdAt: -1, _id: -1 })
      .populate({
        path: "technicianId",
        select: TECHNICIAN_SUMMARY_FIELDS,
        populate: { path: "userId", select: TECHNICIAN_USER_FIELDS },
      })
      .lean();

    // Skip favorites whose technician profile or account no longer exists.
    const results = favorites
      .filter((favorite) => favorite.technicianId && favorite.technicianId.userId)
      .map((favorite) => toFavoriteResponse(favorite, favorite.technicianId));

    return res.status(200).json({
      success: true,
      count: results.length,
      favorites: results,
    });
  } catch (error) {
    console.error("[FAVORITES][LIST]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load your favorite technicians.",
    });
  }
};

// Save a technician to the signed-in customer's favorites.
const addFavorite = async (req, res) => {
  try {
    if (rejectNonCustomer(req, res)) return;

    const { technicianId } = req.body || {};

    if (technicianId === undefined || technicianId === null || technicianId === "") {
      return res.status(400).json({
        success: false,
        message: "Technician ID is required.",
      });
    }

    if (!isValidTechnicianId(technicianId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID.",
      });
    }

    const technician = await TechnicianProfile.findById(technicianId)
      .select(TECHNICIAN_SUMMARY_FIELDS)
      .populate({ path: "userId", select: TECHNICIAN_USER_FIELDS })
      .lean();

    if (!technician || !technician.userId) {
      return res.status(404).json({
        success: false,
        message: "Technician not found.",
      });
    }

    let favorite;
    try {
      favorite = await Favorite.create({
        customerId: req.user._id,
        technicianId: technician._id,
      });
    } catch (error) {
      // The unique (customerId, technicianId) index rejects duplicates,
      // including two simultaneous requests for the same technician.
      if (error && error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "This technician is already in your favorites.",
        });
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Technician added to your favorites.",
      favorite: toFavoriteResponse(favorite, technician),
    });
  } catch (error) {
    console.error("[FAVORITES][ADD]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add the technician to your favorites.",
    });
  }
};

// Remove a technician from the signed-in customer's favorites.
// The owner is part of the delete filter, so another customer's favorite
// can never be removed.
const removeFavorite = async (req, res) => {
  try {
    if (rejectNonCustomer(req, res)) return;

    const { technicianId } = req.params;

    if (!isValidTechnicianId(technicianId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID.",
      });
    }

    const result = await Favorite.deleteOne({
      customerId: req.user._id,
      technicianId,
    });

    if (!result || result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "This technician is not in your favorites.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Technician removed from your favorites.",
      technicianId,
    });
  } catch (error) {
    console.error("[FAVORITES][REMOVE]", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove the technician from your favorites.",
    });
  }
};

module.exports = {
  getFavorites,
  addFavorite,
  removeFavorite,
};
