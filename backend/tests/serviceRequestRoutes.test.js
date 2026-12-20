const test = require("node:test");
const assert = require("node:assert/strict");

const router = require("../routes/serviceRequestRoutes");
const { protect } = require("../middleware/authMiddleware");
const {
  serviceRequestRateLimiter,
} = require("../middleware/serviceRequestRateLimiter");

test("service request mutation routes apply rate limiting before authentication", () => {
  const mutationRoutes = router.stack.filter(
    (layer) =>
      layer.route &&
      (
        layer.route.path === "/" ||
        layer.route.path === "/:id/status" ||
        layer.route.path === "/:id/cancel"
      )
  );

  assert.equal(mutationRoutes.length, 3);

  for (const layer of mutationRoutes) {
    const handlers = layer.route.stack.map(
      (routeLayer) => routeLayer.handle
    );

    assert.equal(handlers[0], serviceRequestRateLimiter);
    assert.equal(handlers[1], protect);
    assert.equal(handlers.length, 4);
    assert.equal(typeof handlers[2], "function");
    assert.equal(typeof handlers[3], "function");
  }
});
