const { rateLimit } = require("express-rate-limit");

const createReviewRateLimiter = (limit, message) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
  message: { message },
  // Express trust proxy is not enabled, so req.ip uses the socket address
  // and does not accept arbitrary X-Forwarded-For values as the client identity.
});

// Submitting reviews is rare; reading them happens on page loads.
const reviewSubmissionRateLimiter = createReviewRateLimiter(
  10,
  "Too many review submissions. Please try again later."
);

const reviewReadRateLimiter = createReviewRateLimiter(
  100,
  "Too many review requests. Please try again later."
);

module.exports = {
  reviewSubmissionRateLimiter,
  reviewReadRateLimiter,
};
