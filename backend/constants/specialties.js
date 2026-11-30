// Specialties offered at registration. The technician profile page accepts free
// text, so each one also lists the spellings we treat as the same trade.
const SPECIALTY_ALIASES = {
  Electrical: ["electrical", "electrician", "electricity", "كهرباء", "كهربائي"],
  Plumbing: ["plumbing", "plumber", "سباكة", "سباك"],
  AC: ["ac", "a/c", "air conditioning", "تكييف"],
  Carpentry: ["carpentry", "carpenter", "نجارة", "نجار"],
  General: ["general"],
};

// Return a case-insensitive pattern for a supported specialty, or null.
const getSpecialtyPattern = (value) => {
  const requested = value.trim().toLowerCase();

  const specialty = Object.keys(SPECIALTY_ALIASES).find(
    (name) => name.toLowerCase() === requested
  );

  return specialty
    ? new RegExp(`^(${SPECIALTY_ALIASES[specialty].join("|")})$`, "i")
    : null;
};

module.exports = { getSpecialtyPattern };
