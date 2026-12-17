const User = require("../models/User");
const TechnicianProfile = require("../models/TechnicianProfile");
const { withRatingSummaries } = require("../utils/technicianRatings");
const { getSpecialtyPattern } = require("../constants/specialties");
const { normalizeGovernorate } = require("../utils/registrationValidation");

// List available technicians, optionally filtered by specialty and governorate.
// This endpoint is public, so it never returns email or phone.
const searchTechnicians = async (req, res) => {
  try {
    const { specialty, area } = req.query;
    const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
    const sort = req.query.sort || "experience";

    if (!["experience", "price"].includes(sort)) {
      return res.status(400).json({ success: false, message: "Unknown sort option." });
    }

    // Busy technicians are never listed.
    const filter = { isAvailable: true };

    if (specialty) {
      const pattern =
        typeof specialty === "string" ? getSpecialtyPattern(specialty) : null;

      if (!pattern) {
        return res.status(400).json({
          success: false,
          message: "Unknown specialty.",
        });
      }

      filter.specialty = pattern;
    }

    // The governorate is stored on the User, not on the TechnicianProfile.
    if (area) {
      const governorate = normalizeGovernorate(area);

      if (!governorate) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid Egyptian governorate.",
        });
      }

      const usersInArea = await User.find({
        role: "TECHNICIAN",
        // Case-insensitive: some older accounts saved it in lowercase.
        // `governorate` comes from our own list, so it is safe in a pattern.
        area: new RegExp(`^${governorate}$`, "i"),
      }).select("_id");

      filter.userId = { $in: usersInArea.map((user) => user._id) };
    }

    const profiles = await TechnicianProfile.find(filter)
      .populate({ path: "userId", select: "name area" })
      .lean();

    const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const keywordPattern = query ? new RegExp(escapeRegex(query), "i") : null;
    let technicians = profiles
      .filter((profile) => profile.userId)
      .map((profile) => {
        const services = profile.services || [];
        const servicePrices = services.map((service) => service.price).filter(Number.isFinite);
        return {
          id: profile._id,
          name: profile.userId.name,
          area: normalizeGovernorate(profile.userId.area) || profile.userId.area,
          specialty: profile.specialty,
          experienceYears: profile.experienceYears,
          bio: profile.bio || "",
          services,
          startingPrice: servicePrices.length ? Math.min(...servicePrices) : null,
        };
      });

    if (keywordPattern) {
      technicians = technicians.filter((technician) =>
        keywordPattern.test(technician.name) ||
        keywordPattern.test(technician.specialty) ||
        technician.services.some((service) =>
          keywordPattern.test(service.name) ||
          keywordPattern.test(service.description) ||
          keywordPattern.test(service.category)
        )
      );
    }

    // Added after filtering so only the listed technicians are aggregated.
    technicians = await withRatingSummaries(technicians);

    technicians.sort((first, second) => {
      if (sort === "price") {
        if (first.startingPrice === null && second.startingPrice !== null) return 1;
        if (second.startingPrice === null && first.startingPrice !== null) return -1;
        if (first.startingPrice !== second.startingPrice) return (first.startingPrice ?? 0) - (second.startingPrice ?? 0);
      }
      return (second.experienceYears || 0) - (first.experienceYears || 0) || String(first.id).localeCompare(String(second.id));
    });

    return res.status(200).json({
      success: true,
      count: technicians.length,
      technicians,
    });
  } catch (error) {
    console.error("[TECHNICIAN][SEARCH]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search for technicians.",
    });
  }
};

module.exports = { searchTechnicians };
