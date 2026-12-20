const { rateLimit } = require("express-rate-limit");

// Favorites are read on page loads and toggled while browsing, so the budget
// is higher than for service request actions.
const favoriteRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
  message: {
    message: "Too many favorite actions. Please try again later.",
  },
  // Express trust proxy is not enabled, so req.ip uses the socket address
  // and does not accept arbitrary X-Forwarded-For values as the client identity.
});

module.exports = {
  favoriteRateLimiter,
};
