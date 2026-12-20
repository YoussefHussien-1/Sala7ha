const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Notification = require("../models/Notification");
const {
  createNotification,
} = require("../utils/notificationService");

const originalCreate = Notification.create;
const originalFindOne = Notification.findOne;

afterEach(() => {
  Notification.create = originalCreate;
  Notification.findOne = originalFindOne;
});

const data = {
  recipientId: new mongoose.Types.ObjectId(),
  requestId: new mongoose.Types.ObjectId(),
  title: "Service Request Update",
  message: "Your request has been accepted.",
  eventType: "ACCEPTED",
};

test("creates a new unread notification", async () => {
  Notification.create = async (payload) => payload;

  const result = await createNotification(data);

  assert.equal(result.eventType, "ACCEPTED");
  assert.equal(result.isRead, false);
  assert.equal(String(result.recipientId), String(data.recipientId));
});

test("returns existing notification on duplicate event", async () => {
  const existing = {
    ...data,
    isRead: true,
  };

  Notification.create = async () => {
    throw Object.assign(new Error("Duplicate key"), {
      code: 11000,
      keyPattern: {
        recipientId: 1,
        requestId: 1,
        eventType: 1,
      },
    });
  };

  Notification.findOne = async (filter) => {
    assert.equal(String(filter.recipientId.$eq), String(data.recipientId));
    assert.equal(String(filter.requestId.$eq), String(data.requestId));
    assert.equal(filter.eventType.$eq, data.eventType);
    return existing;
  };

  const result = await createNotification(data);

  assert.equal(result, existing);
  assert.equal(result.isRead, true);
});

test("rejects notifications without eventType", async () => {
  await assert.rejects(
    () => createNotification({
      ...data,
      eventType: undefined,
    }),
    /eventType is required/
  );
});

test("propagates unexpected database errors", async () => {
  Notification.create = async () => {
    throw new Error("Database unavailable");
  };

  await assert.rejects(
    () => createNotification(data),
    /Database unavailable/
  );
});

test("allows different events for the same request", async () => {
  const created = [];

  Notification.create = async (payload) => {
    created.push(payload);
    return payload;
  };

  await createNotification(data);

  await createNotification({
    ...data,
    eventType: "COMPLETED",
    message: "Your service has been completed.",
  });

  assert.equal(created.length, 2);
  assert.notEqual(created[0].eventType, created[1].eventType);
});

test("rejects injection operators in recipientId", async () => {
  Notification.create = async () => {
    assert.fail("Database must not be accessed");
  };

  await assert.rejects(
    () => createNotification({
      ...data,
      recipientId: { $ne: null },
    }),
    /Invalid recipientId/
  );
});

test("rejects injection operators in requestId", async () => {
  Notification.create = async () => {
    assert.fail("Database must not be accessed");
  };

  await assert.rejects(
    () => createNotification({
      ...data,
      requestId: { $gt: "" },
    }),
    /Invalid requestId/
  );
});

test("rejects injection operators in eventType", async () => {
  Notification.create = async () => {
    assert.fail("Database must not be accessed");
  };

  await assert.rejects(
    () => createNotification({
      ...data,
      eventType: { $ne: null },
    }),
    /Invalid notification eventType/
  );
});

test("rejects unsupported notification events", async () => {
  await assert.rejects(
    () => createNotification({
      ...data,
      eventType: "INVALID_EVENT",
    }),
    /Invalid notification eventType/
  );
});
