const { normalizeGovernorate } = require("./registrationValidation");

// The public card shape of a technician, shared by search and favorites so
// the frontend TechnicianCard receives the same fields everywhere.
// `profile` is a TechnicianProfile whose userId is populated with name and area.
// Email and phone are never included.
const toTechnicianSummary = (profile) => {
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
    isAvailable: profile.isAvailable !== false,
  };
};

module.exports = { toTechnicianSummary };
