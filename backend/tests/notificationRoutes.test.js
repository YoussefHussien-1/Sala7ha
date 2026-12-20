const test = require("node:test");
const assert = require("node:assert/strict");

const router = require("../routes/notificationRoutes");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/authMiddleware");
const {
  notificationRateLimiter,
} = require("../middleware/notificationRateLimiter");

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

test("notifications expose the expected routes", () => {
  const routes = router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods),
    }));

  assert.deepEqual(routes, [
    { path: "/", methods: ["get"] },
    { path: "/unread-count", methods: ["get"] },
    { path: "/:id/read", methods: ["patch"] },
  ]);
});

test("notifications apply rate limits before authentication", () => {
  const routes = router.stack.filter((layer) => layer.route);

  assert.equal(routes.length, 3);

  for (const layer of routes) {
    assert.equal(
      layer.route.stack[0].handle,
      notificationRateLimiter
    );
    assert.equal(layer.route.stack[1].handle, protect);
  }
});

test("notifications reject requests without a token", async () => {
  const response = createResponse();
  let passed = false;

  await protect(
    { headers: {} },
    response,
    () => { passed = true; }
  );

  assert.equal(passed, false);
  assert.equal(response.statusCode, 401);
});

test("notifications allow customers and technicians", async () => {
  const roleCheck = router.stack.find(layer => layer.route).route.stack[2].handle;

  for (const role of ["CUSTOMER", "TECHNICIAN"]) {
    let passed = false;

    await roleCheck(
      { user: { role } },
      createResponse(),
      () => { passed = true; }
    );

    assert.equal(passed, true);
  }
});

test("notifications reject unsupported roles", async () => {
  const roleCheck = router.stack.find(layer => layer.route).route.stack[2].handle;
  const response = createResponse();
  let passed = false;

  await roleCheck(
    { user: { role: "ADMIN" } },
    response,
    () => { passed = true; }
  );

  assert.equal(passed, false);
  assert.equal(response.statusCode, 403);
});

test("notification schema defines a unique event index", () => {
  const index = Notification.schema.indexes().find(
    ([fields]) =>
      fields.recipientId === 1 &&
      fields.requestId === 1 &&
      fields.eventType === 1
  );

  assert.ok(index);
  assert.equal(index[1].unique, true);

  assert.deepEqual(
    index[1].partialFilterExpression,
    { eventType: { $exists: true } }
  );
});

test("rate limiter blocks excessive requests per IP", async () => {
  const express = require("express");
  const app = express();

  app.get(
    "/test",
    (req, res, next) => {
      req.user = {
        _id: req.headers["x-test-user"],
      };
      next();
    },
    notificationRateLimiter,
    (req, res) => {
      res.status(200).json({ success: true });
    }
  );

  const server = app.listen(0, "127.0.0.1");

  try {
    await new Promise((resolve) => {
      if (server.listening) resolve();
      else server.once("listening", resolve);
    });

    const url = `http://127.0.0.1:${server.address().port}/test`;

    const request = (user) =>
      fetch(url, {
        headers: { "x-test-user": user },
      });

    for (let i = 0; i < 300; i++) {
      const response = await request("test-user-1");
      assert.equal(response.status, 200);
      await response.text();
    }

    const blocked = await request("test-user-1");
    assert.equal(blocked.status, 429);
    await blocked.text();

    const otherUser = await request("test-user-2");
    assert.equal(otherUser.status, 429);
    await otherUser.text();

  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
