const test = require("node:test");
const assert = require("node:assert/strict");

const {
  registerRateLimiter,
  loginRateLimiter,
  accountUpdateRateLimiter,
} = require("../middleware/authRateLimiter");

const { protect } = require("../middleware/authMiddleware");

const controllerPath = require.resolve("../controllers/authController");
const routePath = require.resolve("../routes/authRoutes");

const previousControllerModule = require.cache[controllerPath];
const previousRouteModule = require.cache[routePath];

let registerCalls = 0;
let loginCalls = 0;

require.cache[controllerPath] = {
  id: controllerPath,
  filename: controllerPath,
  loaded: true,
  exports: {
    registerUser: (_req, res) => {
      registerCalls += 1;
      return res.status(201).json({ success: true });
    },
    loginUser: (_req, res) => {
      loginCalls += 1;
      return res.status(200).json({ success: true });
    },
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
    originalUrl: `/api/auth${path}`,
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

test("authentication routes apply dedicated rate limiters before controllers", async () => {
  const registerRoute = routeFor("post", "/register");
  const loginRoute = routeFor("post", "/login");

  assert.ok(registerRoute);
  assert.ok(loginRoute);

  const registerHandlers = registerRoute.route.stack.map((layer) => layer.handle);
  const loginHandlers = loginRoute.route.stack.map((layer) => layer.handle);

  assert.equal(registerHandlers[0], registerRateLimiter);
  assert.equal(loginHandlers[0], loginRateLimiter);

  assert.equal(registerHandlers.length, 2);
  assert.equal(loginHandlers.length, 2);

  const registerIp = "192.0.2.20";
  const loginIp = "192.0.2.21";

  registerCalls = 0;
  loginCalls = 0;

  registerRateLimiter.resetKey(registerIp);
  loginRateLimiter.resetKey(loginIp);

  try {
    for (let index = 0; index < 10; index += 1) {
      const response = await runRoute("POST", "/register", registerIp);
      assert.equal(response.statusCode, 201);
    }

    assert.equal(registerCalls, 10);

    const limitedRegister = await runRoute("POST", "/register", registerIp);

    assert.equal(limitedRegister.statusCode, 429);
    assert.equal(
      limitedRegister.body.message,
      "Too many registration attempts. Please try again later."
    );
    assert.equal(registerCalls, 10);

    for (let index = 0; index < 5; index += 1) {
      const response = await runRoute("POST", "/login", loginIp);
      assert.equal(response.statusCode, 200);
    }

    assert.equal(loginCalls, 5);

    const limitedLogin = await runRoute("POST", "/login", loginIp);

    assert.equal(limitedLogin.statusCode, 429);
    assert.equal(
      limitedLogin.body.message,
      "Too many login attempts. Please try again later."
    );
    assert.equal(loginCalls, 5);
  } finally {
    registerRateLimiter.resetKey(registerIp);
    loginRateLimiter.resetKey(loginIp);
  }
});

test("customer account update route rate limits before authentication", async () => {
  const updateRoute = routeFor("put", "/me");
  assert.ok(updateRoute);

  const handlers = updateRoute.route.stack.map((layer) => layer.handle);

  assert.equal(handlers.length, 4);
  assert.equal(handlers[0], accountUpdateRateLimiter);
  assert.equal(handlers[1], protect);
  assert.equal(typeof handlers[2], "function");
  assert.equal(typeof handlers[3], "function");

  const ip = "192.0.2.22";
  accountUpdateRateLimiter.resetKey(ip);

  try {
    for (let index = 0; index < 20; index += 1) {
      const response = await runRoute("PUT", "/me", ip);
      assert.equal(response.statusCode, 401);
    }

    const limitedResponse = await runRoute("PUT", "/me", ip);

    assert.equal(limitedResponse.statusCode, 429);
    assert.equal(
      limitedResponse.body.message,
      "Too many account update requests. Please try again later."
    );
  } finally {
    accountUpdateRateLimiter.resetKey(ip);
  }
});

test.after(() => {
  delete require.cache[routePath];
  delete require.cache[controllerPath];

  if (previousRouteModule) require.cache[routePath] = previousRouteModule;
  if (previousControllerModule) require.cache[controllerPath] = previousControllerModule;
});
