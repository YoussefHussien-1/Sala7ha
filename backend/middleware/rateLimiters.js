const { rateLimit } = require("express-rate-limit");

// Common configuration
const createAuthLimiter = (message) => {
  return rateLimit({
    windowMs: 15 * 60 * 1000,

    // Maximum requests from one IP
    limit: 10,

    standardHeaders: true,
    legacyHeaders: false,

    handler: (req, res) => {
      return res.status(429).json({
        success: false,
        code: "TOO_MANY_REQUESTS",
        message,
      });
    },
  });
};

// Registration protection
const registerLimiter = createAuthLimiter(
  "Too many registration attempts. Please wait 15 minutes and try again."
);

// Login protection
const loginLimiter = createAuthLimiter(
  "Too many login attempts. Please wait 15 minutes and try again."
);

module.exports = {
  registerLimiter,
  loginLimiter,
};