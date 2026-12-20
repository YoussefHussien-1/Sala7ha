const { rateLimit } = require("express-rate-limit");

const notificationRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
  keyGenerator: (req) => String(req.user._id),
  message: {
    success: false,
    message: "Too many notification requests. Please try again later.",
  },
});

module.exports = {
  notificationRateLimiter,
};
