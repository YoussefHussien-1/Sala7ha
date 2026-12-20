const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Notification = require("../models/Notification");

const {
  getNotifications,
  getUnreadCount,
  markAsRead,
} = require("../controllers/notificationController");

const {
  createNotification,
} = require("../utils/notificationService");

const originalMethods = {
  find: Notification.find,
  countDocuments: Notification.countDocuments,
  findOneAndUpdate: Notification.findOneAndUpdate,
  create: Notification.create,
};

test.afterEach(() => {
  Object.assign(Notification, originalMethods);
});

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

// Test 1: Create notification
test("creates an unread notification", async () => {
  const recipientId = new mongoose.Types.ObjectId();
  const requestId = new mongoose.Types.ObjectId();

  Notification.create = async (data) => data;

  const notification = await createNotification({
    recipientId,
    requestId,
    title: "New Request",
    eventType: "NEW_REQUEST",
    message: "You received a new request.",
  });

  assert.equal(String(notification.recipientId), String(recipientId));
  assert.equal(String(notification.requestId), String(requestId));
  assert.equal(notification.title, "New Request");
  assert.equal(
    notification.message,
    "You received a new request."
  );
  assert.equal(notification.isRead, false);
});

// Test 2: Notification ownership
test("returns only current user's notifications", async () => {
  const userId = new mongoose.Types.ObjectId();

  const notifications = [
    {
      recipientId: userId,
      title: "New Request",
      isRead: false,
    },
  ];

  Notification.find = (filter) => {
    assert.deepEqual(filter, {
      recipientId: userId,
    });

    return {
      sort(order) {
        assert.deepEqual(order, { createdAt: -1 });
        return Promise.resolve(notifications);
      },
    };
  };

  const response = createResponse();

  await getNotifications(
    { user: { _id: userId } },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.count, 1);
  assert.deepEqual(
    response.body.notifications,
    notifications
  );
});

// Test 3: Unread count
test("counts only current user's unread notifications", async () => {
  const userId = new mongoose.Types.ObjectId();

  Notification.countDocuments = async (filter) => {
    assert.deepEqual(filter, {
      recipientId: userId,
      isRead: false,
    });

    return 3;
  };

  const response = createResponse();

  await getUnreadCount(
    { user: { _id: userId } },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.count, 3);
});

// Test 4: Mark as read
test("marks an owned notification as read", async () => {
  const userId = new mongoose.Types.ObjectId();
  const notificationId = new mongoose.Types.ObjectId();

  Notification.findOneAndUpdate = async (
    filter,
    update,
    options
  ) => {
    assert.deepEqual(filter, {
      _id: String(notificationId),
      recipientId: userId,
    });

    assert.deepEqual(update, {
      $set: { isRead: true },
    });

    assert.deepEqual(options, { new: true });

    return {
      _id: notificationId,
      recipientId: userId,
      isRead: true,
    };
  };

  const response = createResponse();

  await markAsRead(
    {
      params: { id: String(notificationId) },
      user: { _id: userId },
    },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.notification.isRead, true);
});

// Test 5: Prevent unauthorized access
test("cannot mark another user's notification as read", async () => {
  const userId = new mongoose.Types.ObjectId();
  const notificationId = new mongoose.Types.ObjectId();

  Notification.findOneAndUpdate = async (filter) => {
    assert.deepEqual(filter, {
      _id: String(notificationId),
      recipientId: userId,
    });

    return null;
  };

  const response = createResponse();

  await markAsRead(
    {
      params: { id: String(notificationId) },
      user: { _id: userId },
    },
    response
  );

  assert.equal(response.statusCode, 404);
  assert.equal(response.body.success, false);
});

// Test 6: Invalid notification ID
test("rejects invalid notification IDs", async () => {
  const userId = new mongoose.Types.ObjectId();

  let databaseCalled = false;

  Notification.findOneAndUpdate = async () => {
    databaseCalled = true;
    return null;
  };

  const response = createResponse();

  await markAsRead(
    {
      params: { id: "invalid-id" },
      user: { _id: userId },
    },
    response
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.success, false);
  assert.equal(databaseCalled, false);
});