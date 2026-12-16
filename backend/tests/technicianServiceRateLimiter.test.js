const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { protect } = require("../middleware/authMiddleware");
const { technicianServiceRateLimiter } = require("../middleware/technicianServiceRateLimiter");

const respond = (status) => (_req, res) => res.status(status).json({ success: true });

test("technician service mutation routes throttle before auth and preserve technician authorization", async () => {
  const secret = "technician-service-rate-limit-test-secret";
  const previousSecret = process.env.JWT_SECRET;
  const originalFindById = User.findById;
  const controllerPath = require.resolve("../controllers/technicianController");
  const routePath = require.resolve("../routes/technicianRoutes");
  const previousControllerModule = require.cache[controllerPath];
  const previousRouteModule = require.cache[routePath];
  let userLookups = 0;

  process.env.JWT_SECRET = secret;
  User.findById = (userId) => ({
    select: async () => {
      userLookups += 1;
      return {
        _id: userId,
        role: userId === "customer-user" ? "CUSTOMER" : "TECHNICIAN",
      };
    },
  });

  const controllers = {
    getTechnicianProfile: respond(200),
    updateTechnicianProfile: respond(200),
    updateAvailability: respond(200),
    addTechnicianService: respond(201),
    updateTechnicianService: respond(200),
    deleteTechnicianService: respond(200),
  };
  require.cache[controllerPath] = {
    id: controllerPath,
    filename: controllerPath,
    loaded: true,
    exports: controllers,
  };
  delete require.cache[routePath];
  const technicianRoutes = require(routePath);

  const mutationRoutes = technicianRoutes.stack
    .filter((layer) => layer.route && ["/services", "/services/:serviceId"].includes(layer.route.path));
  assert.equal(mutationRoutes.length, 3);
  for (const layer of mutationRoutes) {
    const handlers = layer.route.stack.map((routeLayer) => routeLayer.handle);
    assert.equal(handlers[0], technicianServiceRateLimiter);
    assert.equal(handlers[1], protect);
    assert.equal(handlers.length, 4);
    assert.equal(typeof handlers[2], "function");
    assert.equal(typeof handlers[3], "function");
  }

  const restore = () => {
    User.findById = originalFindById;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
    delete require.cache[routePath];
    if (previousRouteModule) require.cache[routePath] = previousRouteModule;
    if (previousControllerModule) require.cache[controllerPath] = previousControllerModule;
    else delete require.cache[controllerPath];
  };

  const tokenFor = (userId) => jwt.sign({ userId }, secret);
  const runRoute = async (method, path, userId) => {
    const routeLayer = mutationRoutes.find((layer) => layer.route.path === path && layer.route.methods[method.toLowerCase()]);
    assert.ok(routeLayer, `expected a ${method} ${path} route`);
    const req = {
      app: { get: (name) => name === "trust proxy" ? false : undefined },
      headers: userId ? { authorization: `Bearer ${tokenFor(userId)}` } : {},
      ip: "192.0.2.10",
      method,
      originalUrl: `/api/technician${path}`,
      path,
      socket: { remoteAddress: "192.0.2.10" },
    };
    const response = {
      body: undefined,
      headers: new Map(),
      headersSent: false,
      statusCode: 200,
      writableEnded: false,
      append(name, value) {
        const existing = this.headers.get(name);
        this.headers.set(name, existing ? `${existing}, ${value}` : value);
      },
      getHeader(name) { return this.headers.get(name); },
      setHeader(name, value) { this.headers.set(name, value); },
      status(code) { this.statusCode = code; return this; },
      send(body) { this.body = body; this.headersSent = true; this.writableEnded = true; },
      json(body) { this.body = body; this.headersSent = true; this.writableEnded = true; },
    };

    return new Promise((resolve, reject) => {
      const handlers = routeLayer.route.stack.map((layer) => layer.handle);
      let index = 0;
      const next = (error) => {
        if (error) return reject(error);
        if (response.writableEnded) return resolve(response);
        const handler = handlers[index++];
        if (!handler) return resolve(response);
        try {
          Promise.resolve(handler(req, response, next))
            .then(() => {
              if (response.writableEnded) resolve(response);
            })
            .catch(reject);
        } catch (handlerError) {
          reject(handlerError);
        }
      };
      next();
    });
  };

  try {
    assert.equal((await runRoute("POST", "/services", "technician-user")).statusCode, 201);
    assert.equal((await runRoute("PUT", "/services/:serviceId", "technician-user")).statusCode, 200);
    assert.equal((await runRoute("DELETE", "/services/:serviceId", "technician-user")).statusCode, 200);
    assert.equal((await runRoute("POST", "/services", "customer-user")).statusCode, 403);
    assert.equal((await runRoute("POST", "/services")).statusCode, 401);

    for (let index = 0; index < 15; index += 1) {
      assert.equal((await runRoute("POST", "/services")).statusCode, 401);
    }

    const lookupsBeforeLimit = userLookups;
    const limitedResponse = await runRoute("POST", "/services", "technician-user");
    assert.equal(limitedResponse.statusCode, 429);
    assert.equal(limitedResponse.body.message, "Too many service changes. Please try again later.");
    assert.equal(userLookups, lookupsBeforeLimit, "the limiter must reject before authentication performs its user lookup");
  } finally {
    restore();
    await technicianServiceRateLimiter.resetKey("192.0.2.10");
  }
});
