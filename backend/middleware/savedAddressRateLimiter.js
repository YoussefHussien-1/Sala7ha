const { rateLimit } = require("express-rate-limit");

const createSavedAddressRateLimiter = (limit, message) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
  message: { message },
  // Express trust proxy is not enabled, so req.ip uses the socket address.
});

const savedAddressReadRateLimiter = createSavedAddressRateLimiter(
  100,
  "Too many saved address requests. Please try again later."
);

const savedAddressWriteRateLimiter = createSavedAddressRateLimiter(
  20,
  "Too many saved address changes. Please try again later."
);

module.exports = {
  savedAddressReadRateLimiter,
  savedAddressWriteRateLimiter,
};
