const test = require("node:test");
const assert = require("node:assert/strict");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  savedAddressReadRateLimiter,
  savedAddressWriteRateLimiter,
} = require("../middleware/savedAddressRateLimiter");

const controllerPath = require.resolve("../controllers/savedAddressController");
const routePath = require.resolve("../routes/savedAddressRoutes");

const previousControllerModule = require.cache[controllerPath];
const previousRouteModule = require.cache[routePath];

const controllerCalls = {
  get: 0,
  create: 0,
  update: 0,
  delete: 0,
  setDefault: 0,
};

const respond = (name) => (_req, res) => {
  controllerCalls[name] += 1;
  return res.status(200).json({ success: true });
};

require.cache[controllerPath] = {
  id: controllerPath,
  filename: controllerPath,
  loaded: true,
  exports: {
    getSavedAddresses: respond("get"),
    createSavedAddress: respond("create"),
    updateSavedAddress: respond("update"),
    deleteSavedAddress: respond("delete"),
    setDefaultSavedAddress: respond("setDefault"),
  },
};

delete require.cache[routePath];
const router = require(routePath);

const routeFor = (method, path) =>
  router.stack.find(
    (layer) =>
      layer.route &&
      layer.route.path === path &&
      layer.route.methods[method]
  );

const createResponse = () => ({
  statusCode: 200,
  body: null,
  headers: new Map(),
  headersSent: false,
  writableEnded: false,

  append(name, value) {
    const existing = this.headers.get(name);
    this.headers.set(name, existing ? `${existing}, ${value}` : value);
  },

  getHeader(name) {
    return this.headers.get(name);
  },

  setHeader(name, value) {
    this.headers.set(name, value);
  },

  status(code) {
    this.statusCode = code;
    return this;
  },

  send(body) {
    this.body = body;
    this.headersSent = true;
    this.writableEnded = true;
    return this;
  },

  json(body) {
    this.body = body;
    this.headersSent = true;
    this.writableEnded = true;
    return this;
  },
});

const runRoute = async (method, path, ip) => {
  const routeLayer = routeFor(method.toLowerCase(), path);
  assert.ok(routeLayer, `Expected ${method} ${path} route`);

  const req = {
    app: { get: (name) => name === "trust proxy" ? false : undefined },
    headers: {},
    ip,
    method,
    originalUrl: `/api/saved-addresses${path}`,
    path,
    socket: { remoteAddress: ip },
  };

  const res = createResponse();
  const handlers = routeLayer.route.stack.map((layer) => layer.handle);

  return new Promise((resolve, reject) => {
    let index = 0;

    const next = (error) => {
      if (error) return reject(error);
      if (res.writableEnded) return resolve(res);

      const handler = handlers[index++];
      if (!handler) return resolve(res);

      try {
        Promise.resolve(handler(req, res, next))
          .then(() => {
            if (res.writableEnded) resolve(res);
          })
          .catch(reject);
      } catch (handlerError) {
        reject(handlerError);
      }
    };

    next();
  });
};

test("saved address routes rate limit before authentication and preserve customer authorization", async () => {
  const routeDefinitions = [
    ["get", "/", savedAddressReadRateLimiter],
    ["post", "/", savedAddressWriteRateLimiter],
    ["put", "/:id", savedAddressWriteRateLimiter],
    ["delete", "/:id", savedAddressWriteRateLimiter],
    ["patch", "/:id/default", savedAddressWriteRateLimiter],
  ];

  for (const [method, path, limiter] of routeDefinitions) {
    const routeLayer = routeFor(method, path);
    assert.ok(routeLayer, `Expected ${method.toUpperCase()} ${path}`);

    const handlers = routeLayer.route.stack.map((layer) => layer.handle);

    assert.equal(handlers.length, 4);
    assert.equal(handlers[0], limiter);
    assert.equal(handlers[1], protect);

    const roleCheck = handlers[2];

    let customerPassed = false;
    await roleCheck(
      { user: { role: "CUSTOMER" } },
      createResponse(),
      () => {
        customerPassed = true;
      }
    );
    assert.equal(customerPassed, true);

    const technicianResponse = createResponse();
    let technicianPassed = false;

    await roleCheck(
      { user: { role: "TECHNICIAN" } },
      technicianResponse,
      () => {
        technicianPassed = true;
      }
    );

    assert.equal(technicianPassed, false);
    assert.equal(technicianResponse.statusCode, 403);
  }

  const readIp = "192.0.2.30";
  const writeIp = "192.0.2.31";

  savedAddressReadRateLimiter.resetKey(readIp);
  savedAddressWriteRateLimiter.resetKey(writeIp);

  try {
    // Reading allows 100 requests, then returns 429.
    for (let index = 0; index < 100; index += 1) {
      const response = await runRoute("GET", "/", readIp);
      assert.equal(response.statusCode, 401);
    }

    const limitedRead = await runRoute("GET", "/", readIp);

    assert.equal(limitedRead.statusCode, 429);
    assert.equal(
      limitedRead.body.message,
      "Too many saved address requests. Please try again later."
    );

    // Each write endpoint allows 20 requests, then returns 429.
    for (const [method, path] of [
      ["POST", "/"],
      ["PUT", "/:id"],
      ["DELETE", "/:id"],
      ["PATCH", "/:id/default"],
    ]) {
      savedAddressWriteRateLimiter.resetKey(writeIp);

      for (let index = 0; index < 20; index += 1) {
        const response = await runRoute(method, path, writeIp);
        assert.equal(response.statusCode, 401);
      }

      const limitedWrite = await runRoute(method, path, writeIp);

      assert.equal(limitedWrite.statusCode, 429);
      assert.equal(
        limitedWrite.body.message,
        "Too many saved address changes. Please try again later."
      );
    }
  } finally {
    savedAddressReadRateLimiter.resetKey(readIp);
    savedAddressWriteRateLimiter.resetKey(writeIp);

    delete require.cache[routePath];
    delete require.cache[controllerPath];

    if (previousRouteModule) require.cache[routePath] = previousRouteModule;
    if (previousControllerModule) require.cache[controllerPath] = previousControllerModule;
  }
});
