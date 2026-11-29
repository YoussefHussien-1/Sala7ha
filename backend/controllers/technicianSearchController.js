const User = require("../models/User");
const TechnicianProfile = require("../models/TechnicianProfile");
const { getSpecialtyPattern } = require("../constants/specialties");
const { normalizeGovernorate } = require("../utils/registrationValidation");

// List available technicians, optionally filtered by specialty and governorate.
// This endpoint is public, so it never returns email or phone.
const searchTechnicians = async (req, res) => {
  try {
    const { specialty, area } = req.query;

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
      .sort({ experienceYears: -1, _id: 1 });

    const technicians = profiles
      // Skip profiles whose user account no longer exists.
      .filter((profile) => profile.userId)
      .map((profile) => ({
        id: profile._id,
        name: profile.userId.name,
        area: normalizeGovernorate(profile.userId.area) || profile.userId.area,
        specialty: profile.specialty,
        experienceYears: profile.experienceYears,
        bio: profile.bio || "",
      }));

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
