const { rateLimit } = require("express-rate-limit");

const createTechnicianServiceRateLimiter = (overrides = {}) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
  message: { message: "Too many service changes. Please try again later." },
  // Express trust proxy is not enabled, so req.ip uses the socket address and
  // does not accept arbitrary X-Forwarded-For values as the client identity.
  ...overrides,
});

const technicianServiceRateLimiter = createTechnicianServiceRateLimiter();

module.exports = {
  createTechnicianServiceRateLimiter,
  technicianServiceRateLimiter,
};
