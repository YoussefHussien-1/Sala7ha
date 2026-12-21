const { rateLimit } = require("express-rate-limit");

const createAuthRateLimiter = (limit, message) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
  message: { message },
  // Express trust proxy is not enabled, so req.ip uses the socket address.
});

const registerRateLimiter = createAuthRateLimiter(
  10,
  "Too many registration attempts. Please try again later."
);

const loginRateLimiter = createAuthRateLimiter(
  5,
  "Too many login attempts. Please try again later."
);

const accountUpdateRateLimiter = createAuthRateLimiter(
  20,
  "Too many account update requests. Please try again later."
);

module.exports = {
  registerRateLimiter,
  loginRateLimiter,
  accountUpdateRateLimiter,
};