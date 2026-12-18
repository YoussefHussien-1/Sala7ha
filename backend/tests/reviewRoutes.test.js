const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const router = require("../routes/reviewRoutes");
const Review = require("../models/Review");
const { protect } = require("../middleware/authMiddleware");
const {
  reviewSubmissionRateLimiter,
  reviewReadRateLimiter,
} = require("../middleware/reviewRateLimiter");

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

const routeFor = (method, path) =>
  router.stack.find((layer) => layer.route && layer.route.path === path && layer.route.methods[method]);
const handlersFor = (method, path) => routeFor(method, path).route.stack.map((layer) => layer.handle);

const runRoleCheck = async (roleCheck, role) => {
  const response = createResponse();
  let passed = false;
  await roleCheck({ user: { role } }, response, () => {
    passed = true;
  });
  return { passed, statusCode: response.statusCode };
};

test("reviews exposes submit, my reviews, and technician reviews routes", () => {
  const routes = router.stack
    .filter((layer) => layer.route)
    .map((layer) => `${Object.keys(layer.route.methods)[0].toUpperCase()} ${layer.route.path}`);

  assert.deepEqual(routes, ["POST /", "GET /mine", "GET /received", "GET /technician/:technicianId"]);
});

test("received reviews route rate limits, authenticates, then allows only technicians", async () => {
  const handlers = handlersFor("get", "/received");

  assert.equal(handlers.length, 4);
  assert.equal(handlers[0], reviewReadRateLimiter);
  assert.equal(handlers[1], protect);
  assert.deepEqual(await runRoleCheck(handlers[2], "CUSTOMER"), { passed: false, statusCode: 403 });
  assert.equal((await runRoleCheck(handlers[2], "TECHNICIAN")).passed, true);
});

test("customer review routes rate limit, authenticate, then allow only customers", async () => {
  for (const [method, path, limiter] of [
    ["post", "/", reviewSubmissionRateLimiter],
    ["get", "/mine", reviewReadRateLimiter],
  ]) {
    const handlers = handlersFor(method, path);
    assert.equal(handlers.length, 4);
    assert.equal(handlers[0], limiter);
    assert.equal(handlers[1], protect);
    assert.deepEqual(await runRoleCheck(handlers[2], "TECHNICIAN"), { passed: false, statusCode: 403 });
    assert.equal((await runRoleCheck(handlers[2], "CUSTOMER")).passed, true);
  }
});

test("technician reviews are readable by any signed-in user", () => {
  const handlers = handlersFor("get", "/technician/:technicianId");

  assert.equal(handlers.length, 3);
  assert.equal(handlers[0], reviewReadRateLimiter);
  assert.equal(handlers[1], protect);
});

test("review routes reject requests without a token", async () => {
  const response = createResponse();
  let passed = false;

  await protect({ headers: {} }, response, () => {
    passed = true;
  });

  assert.equal(passed, false);
  assert.equal(response.statusCode, 401);
});

test("review model allows only one review per service request", () => {
  const uniqueIndex = Review.schema
    .indexes()
    .find(([fields]) => Object.keys(fields).length === 1 && fields.serviceRequestId === 1);

  assert.ok(uniqueIndex, "expected a serviceRequestId index");
  assert.equal(uniqueIndex[1].unique, true);
});

test("review model stores customer, technician, request, rating, comment, and timestamps", async () => {
  const id = () => new mongoose.Types.ObjectId();
  const review = new Review({
    customerId: id(),
    technicianId: id(),
    serviceRequestId: id(),
    rating: 5,
    comment: "  Great work  ",
  });

  await review.validate();
  assert.equal(review.comment, "Great work");
  assert.equal(Review.schema.path("customerId").options.ref, "User");
  assert.equal(Review.schema.path("technicianId").options.ref, "TechnicianProfile");
  assert.equal(Review.schema.path("serviceRequestId").options.ref, "ServiceRequest");
  assert.ok(Review.schema.path("createdAt"));
  assert.ok(Review.schema.path("updatedAt"));
});

test("review model rejects missing fields, out-of-range or fractional ratings, and long comments", async () => {
  const id = () => new mongoose.Types.ObjectId();
  const valid = { customerId: id(), technicianId: id(), serviceRequestId: id(), rating: 3 };

  const missing = await new Review({}).validate().catch((error) => error);
  for (const field of ["customerId", "technicianId", "serviceRequestId", "rating"]) {
    assert.ok(missing.errors[field], `${field} should be required`);
  }

  for (const rating of [0, 6, 2.5]) {
    await assert.rejects(new Review({ ...valid, rating }).validate(), `rating ${rating} should be rejected`);
  }

  await assert.rejects(new Review({ ...valid, comment: "x".repeat(501) }).validate());
});
