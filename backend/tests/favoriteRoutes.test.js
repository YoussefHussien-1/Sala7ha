const test = require("node:test");
const assert = require("node:assert/strict");

const router = require("../routes/favoriteRoutes");
const Favorite = require("../models/Favorite");
const { protect } = require("../middleware/authMiddleware");
const {
  favoriteRateLimiter,
} = require("../middleware/favoriteRateLimiter");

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

const favoriteRoutes = () => router.stack.filter((layer) => layer.route);

test("favorites exposes list, add, and remove routes", () => {
  const routes = favoriteRoutes().map((layer) => ({
    path: layer.route.path,
    methods: Object.keys(layer.route.methods).sort(),
  }));

  assert.deepEqual(routes, [
    { path: "/", methods: ["get"] },
    { path: "/", methods: ["post"] },
    { path: "/:technicianId", methods: ["delete"] },
  ]);
});

test("favorites routes rate limit, then authenticate, then allow only customers", async () => {
  for (const layer of favoriteRoutes()) {
    const handlers = layer.route.stack.map((routeLayer) => routeLayer.handle);

    assert.equal(handlers.length, 4);
    assert.equal(handlers[0], favoriteRateLimiter);
    assert.equal(handlers[1], protect);

    const roleCheck = handlers[2];

    const technicianResponse = createResponse();
    let technicianPassed = false;
    await roleCheck({ user: { role: "TECHNICIAN" } }, technicianResponse, () => {
      technicianPassed = true;
    });
    assert.equal(technicianPassed, false);
    assert.equal(technicianResponse.statusCode, 403);

    let customerPassed = false;
    await roleCheck({ user: { role: "CUSTOMER" } }, createResponse(), () => {
      customerPassed = true;
    });
    assert.equal(customerPassed, true);
  }
});

test("favorites routes reject requests without a token", async () => {
  const response = createResponse();
  let passed = false;

  await protect({ headers: {} }, response, () => {
    passed = true;
  });

  assert.equal(passed, false);
  assert.equal(response.statusCode, 401);
});

test("favorite model enforces one favorite per customer and technician", () => {
  const uniqueIndex = Favorite.schema
    .indexes()
    .find(([fields]) => fields.customerId === 1 && fields.technicianId === 1);

  assert.ok(uniqueIndex, "expected a (customerId, technicianId) index");
  assert.equal(uniqueIndex[1].unique, true);
});

test("favorite model requires a customer and a technician", () => {
  const error = new Favorite({}).validateSync();

  assert.ok(error.errors.customerId);
  assert.ok(error.errors.technicianId);
  assert.equal(Favorite.schema.path("customerId").options.ref, "User");
  assert.equal(Favorite.schema.path("technicianId").options.ref, "TechnicianProfile");
});
