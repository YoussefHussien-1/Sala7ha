const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");
const Notification = require("../models/Notification");
const {
  updateRequestStatus,
  createServiceRequest,
  cancelServiceRequest,
} = require("../controllers/serviceRequestController");

const originalMethods = {
  serviceFindOneAndUpdate: ServiceRequest.findOneAndUpdate,
  serviceFindById: ServiceRequest.findById,
  technicianFindOne: TechnicianProfile.findOne,
  notificationCreate: Notification.create,
  serviceCreate: ServiceRequest.create,
  technicianFindById: TechnicianProfile.findById,
};

function mockQuery(value) {
  return {
    populate() {
      return this;
    },
    select() {
      return this;
    },
    sort() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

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

function restoreModels() {
  ServiceRequest.findOneAndUpdate = originalMethods.serviceFindOneAndUpdate;
  ServiceRequest.findById = originalMethods.serviceFindById;
  TechnicianProfile.findOne = originalMethods.technicianFindOne;
  Notification.create = originalMethods.notificationCreate;
  ServiceRequest.create = originalMethods.serviceCreate;
  TechnicianProfile.findById = originalMethods.technicianFindById;
}

test.afterEach(restoreModels);

test("technician status update writes the next state and its timestamp atomically", async () => {
  const requestId = new mongoose.Types.ObjectId();
  const technicianUserId = new mongoose.Types.ObjectId();
  const technicianProfileId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();

  const updatedRequest = {
    _id: requestId,
    status: "IN_PROGRESS",
    customerId: { _id: customerId },
  };

  const createdNotifications = [];

  Notification.create = async (data) => {
    createdNotifications.push(data);
    return data;
  };
  let capturedFilter;
  let capturedUpdate;
  let capturedOptions;

  TechnicianProfile.findOne = () => mockQuery({ _id: technicianProfileId });
  ServiceRequest.findOneAndUpdate = (filter, update, options) => {
    capturedFilter = filter;
    capturedUpdate = update;
    capturedOptions = options;
    return mockQuery(updatedRequest);
  };

  const response = createResponse();
  await updateRequestStatus(
    {
      params: { id: String(requestId) },
      body: { status: "IN_PROGRESS" },
      user: { _id: technicianUserId, role: "TECHNICIAN" },
    },
    response,
  );

  assert.equal(response.statusCode, 200);
  assert.equal(createdNotifications.length, 2);

  assert.equal(String(createdNotifications[0].recipientId), String(customerId));

  assert.equal(String(createdNotifications[1].recipientId), String(technicianUserId));

  assert.equal(String(createdNotifications[0].requestId), String(requestId));
  assert.equal(response.body.request, updatedRequest);
  assert.equal(capturedFilter.status, "ACCEPTED");
  assert.equal(capturedFilter.technicianId, technicianProfileId);
  assert.equal(capturedUpdate.$set.status, "IN_PROGRESS");
  assert.ok(capturedUpdate.$set.startedAt instanceof Date);
  assert.deepEqual(capturedOptions, { new: true, runValidators: true });
});

test("technician cannot update a request as a customer", async () => {
  const response = createResponse();
  await updateRequestStatus(
    {
      params: { id: String(new mongoose.Types.ObjectId()) },
      body: { status: "ACCEPTED" },
      user: { _id: new mongoose.Types.ObjectId(), role: "CUSTOMER" },
    },
    response,
  );

  assert.equal(response.statusCode, 403);
  assert.match(response.body.message, /Only technicians/);
});

test("technician status update rejects invalid statuses", async () => {
  const response = createResponse();
  await updateRequestStatus(
    {
      params: { id: String(new mongoose.Types.ObjectId()) },
      body: { status: "CANCELLED" },
      user: { _id: new mongoose.Types.ObjectId(), role: "TECHNICIAN" },
    },
    response,
  );

  assert.equal(response.statusCode, 400);
});

test("technician status update rejects a skipped transition", async () => {
  const requestId = new mongoose.Types.ObjectId();
  const technicianUserId = new mongoose.Types.ObjectId();
  const technicianProfileId = new mongoose.Types.ObjectId();
  const currentRequest = {
    technicianId: technicianProfileId,
    status: "ACCEPTED",
  };
  let updateFilter;

  TechnicianProfile.findOne = () => mockQuery({ _id: technicianProfileId });
  ServiceRequest.findOneAndUpdate = (filter) => {
    updateFilter = filter;
    return mockQuery(null);
  };
  ServiceRequest.findById = () => mockQuery(currentRequest);

  const response = createResponse();
  await updateRequestStatus(
    {
      params: { id: String(requestId) },
      body: { status: "COMPLETED" },
      user: { _id: technicianUserId, role: "TECHNICIAN" },
    },
    response,
  );

  assert.equal(updateFilter.status, "IN_PROGRESS");
  assert.equal(response.statusCode, 409);
  assert.equal(response.body.currentStatus, "ACCEPTED");
});

test("technician cannot update another technician's request", async () => {
  const requestId = new mongoose.Types.ObjectId();
  const technicianUserId = new mongoose.Types.ObjectId();
  const ownProfileId = new mongoose.Types.ObjectId();
  const otherProfileId = new mongoose.Types.ObjectId();

  TechnicianProfile.findOne = () => mockQuery({ _id: ownProfileId });
  ServiceRequest.findOneAndUpdate = () => mockQuery(null);
  ServiceRequest.findById = () =>
    mockQuery({
      technicianId: otherProfileId,
      status: "PENDING",
    });

  const response = createResponse();
  await updateRequestStatus(
    {
      params: { id: String(requestId) },
      body: { status: "ACCEPTED" },
      user: { _id: technicianUserId, role: "TECHNICIAN" },
    },
    response,
  );

  assert.equal(response.statusCode, 403);
});

const notificationCases = [
  {
    status: "ACCEPTED",
    from: "PENDING",
    count: 1,
    message: "Your service request has been accepted.",
  },
  {
    status: "REJECTED",
    from: "PENDING",
    count: 1,
    message: "Your service request has been rejected.",
  },
  {
    status: "IN_PROGRESS",
    from: "ACCEPTED",
    count: 2,
    message: "Your service is now in progress.",
  },
  {
    status: "COMPLETED",
    from: "IN_PROGRESS",
    count: 2,
    message: "Your service has been completed.",
  },
];

for (const scenario of notificationCases) {
  test(`creates correct notifications for ${scenario.status}`, async () => {
    const requestId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();
    const technicianUserId = new mongoose.Types.ObjectId();
    const technicianProfileId = new mongoose.Types.ObjectId();

    const notifications = [];

    Notification.create = async (data) => {
      notifications.push(data);
      return data;
    };

    TechnicianProfile.findOne = () => mockQuery({ _id: technicianProfileId });

    ServiceRequest.findOneAndUpdate = (filter) => {
      assert.equal(filter.status, scenario.from);
      assert.equal(filter.technicianId, technicianProfileId);

      return mockQuery({
        _id: requestId,
        status: scenario.status,
        customerId: { _id: customerId },
      });
    };

    const response = createResponse();

    await updateRequestStatus(
      {
        params: { id: String(requestId) },
        body: { status: scenario.status },
        user: {
          _id: technicianUserId,
          role: "TECHNICIAN",
        },
      },
      response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(notifications.length, scenario.count);
    assert.equal(String(notifications[0].recipientId), String(customerId));

    if (scenario.count === 2) {
      assert.equal(String(notifications[1].recipientId), String(technicianUserId));
    }

    for (const notification of notifications) {
      assert.equal(String(notification.requestId), String(requestId));
      assert.equal(notification.message, scenario.message);
      assert.equal(notification.eventType, scenario.status);
      assert.equal(notification.isRead, false);
    }
  });
}

test("notifies technician when a customer creates a request", async () => {
  const customerId = new mongoose.Types.ObjectId();
  const technicianUserId = new mongoose.Types.ObjectId();
  const technicianProfileId = new mongoose.Types.ObjectId();
  const requestId = new mongoose.Types.ObjectId();

  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 7);

  const year = futureDate.getFullYear();
  const month = String(futureDate.getMonth() + 1).padStart(2, "0");
  const day = String(futureDate.getDate()).padStart(2, "0");

  const notifications = [];

  TechnicianProfile.findById = async (id) => {
    assert.equal(String(id), String(technicianProfileId));

    return {
      _id: technicianProfileId,
      userId: technicianUserId,
      isAvailable: true,
    };
  };

  ServiceRequest.create = async (data) => {
    assert.equal(String(data.customerId), String(customerId));
    assert.equal(String(data.technicianId), String(technicianProfileId));
    assert.equal(data.status, "PENDING");

    return {
      _id: requestId,
      ...data,
    };
  };

  Notification.create = async (data) => {
    notifications.push(data);
    return data;
  };

  const response = createResponse();

  await createServiceRequest(
    {
      user: {
        _id: customerId,
        role: "CUSTOMER",
      },
      body: {
        technicianId: String(technicianProfileId),
        description: "Fix a leaking kitchen pipe",
        address: "Maadi, Cairo",
        scheduledAt: `${year}-${month}-${day} 12:00`,
      },
    },
    response,
  );
  assert.equal(response.statusCode, 201);
  assert.equal(notifications.length, 1);
  assert.equal(String(notifications[0].recipientId), String(technicianUserId));
  assert.equal(String(notifications[0].requestId), String(requestId));
  assert.equal(notifications[0].title, "New Service Request");
  assert.equal(notifications[0].eventType, "NEW_REQUEST");
  assert.equal(notifications[0].isRead, false);
});

test("customer can cancel an owned PENDING or ACCEPTED request with an optional reason", async () => {
  for (const currentStatus of ["PENDING", "ACCEPTED"]) {
    const requestId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();
    const updatedRequest = { _id: requestId, status: "CANCELLED" };
    let capturedFilter;
    let capturedUpdate;
    let capturedOptions;

    ServiceRequest.findOneAndUpdate = (filter, update, options) => {
      assert.ok(filter.status.$in.includes(currentStatus));
      capturedFilter = filter;
      capturedUpdate = update;
      capturedOptions = options;
      return mockQuery(updatedRequest);
    };

    const response = createResponse();
    await cancelServiceRequest(
      {
        params: { id: String(requestId) },
        body: { reason: "  Plans changed.  " },
        user: { _id: customerId, role: "CUSTOMER" },
      },
      response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.request, updatedRequest);
    assert.equal(capturedFilter._id, String(requestId));
    assert.equal(capturedFilter.customerId, customerId);
    assert.deepEqual(capturedFilter.status.$in, ["PENDING", "ACCEPTED"]);
    assert.equal(capturedUpdate.$set.status, "CANCELLED");
    assert.equal(capturedUpdate.$set.cancellationReason, "Plans changed.");
    assert.ok(capturedUpdate.$set.cancelledAt instanceof Date);
    assert.deepEqual(capturedOptions, { new: true, runValidators: true });
  }
});

test("customer can cancel without supplying a reason", async () => {
  const requestId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  let capturedUpdate;

  ServiceRequest.findOneAndUpdate = (_filter, update) => {
    capturedUpdate = update;
    return mockQuery({ _id: requestId, status: "CANCELLED" });
  };

  const response = createResponse();
  await cancelServiceRequest(
    {
      params: { id: String(requestId) },
      body: {},
      user: { _id: customerId, role: "CUSTOMER" },
    },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(capturedUpdate.$set.cancellationReason, null);
});

test("customer cancellation rejects requests after work starts or in terminal states", async () => {
  for (const status of ["IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED"]) {
    const requestId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();
    let attemptedUpdate = false;

    ServiceRequest.findOneAndUpdate = () => {
      attemptedUpdate = true;
      return mockQuery(null);
    };
    ServiceRequest.findById = () => mockQuery({
      customerId,
      status,
    });

    const response = createResponse();
    await cancelServiceRequest(
      {
        params: { id: String(requestId) },
        body: {},
        user: { _id: customerId, role: "CUSTOMER" },
      },
      response
    );

    assert.equal(attemptedUpdate, true);
    assert.equal(response.statusCode, 409, `Expected ${status} to be rejected`);
    assert.equal(response.body.currentStatus, status);
  }
});

test("customer cannot cancel another customer's request", async () => {
  const requestId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();

  ServiceRequest.findOneAndUpdate = () => mockQuery(null);
  ServiceRequest.findById = () => mockQuery({
    customerId: ownerId,
    status: "PENDING",
  });

  const response = createResponse();
  await cancelServiceRequest(
    {
      params: { id: String(requestId) },
      body: {},
      user: { _id: customerId, role: "CUSTOMER" },
    },
    response
  );

  assert.equal(response.statusCode, 403);
});

test("technician cannot cancel a customer request", async () => {
  const response = createResponse();
  await cancelServiceRequest(
    {
      params: { id: String(new mongoose.Types.ObjectId()) },
      body: {},
      user: { _id: new mongoose.Types.ObjectId(), role: "TECHNICIAN" },
    },
    response
  );

  assert.equal(response.statusCode, 403);
});

test("customer cancellation rejects invalid request IDs", async () => {
  const response = createResponse();
  await cancelServiceRequest(
    {
      params: { id: "not-an-object-id" },
      body: {},
      user: { _id: new mongoose.Types.ObjectId(), role: "CUSTOMER" },
    },
    response
  );

  assert.equal(response.statusCode, 400);
});

test("customer cancellation validates the optional reason", async () => {
  const customerId = new mongoose.Types.ObjectId();
  const requestId = new mongoose.Types.ObjectId();

  for (const reason of [42, "x".repeat(501)]) {
    const response = createResponse();
    await cancelServiceRequest(
      {
        params: { id: String(requestId) },
        body: { reason },
        user: { _id: customerId, role: "CUSTOMER" },
      },
      response
    );
    assert.equal(response.statusCode, 400);
  }
});

test("customer cancellation returns not found for a missing request", async () => {
  ServiceRequest.findOneAndUpdate = () => mockQuery(null);
  ServiceRequest.findById = () => mockQuery(null);

  const response = createResponse();
  await cancelServiceRequest(
    {
      params: { id: String(new mongoose.Types.ObjectId()) },
      body: {},
      user: { _id: new mongoose.Types.ObjectId(), role: "CUSTOMER" },
    },
    response
  );

  assert.equal(response.statusCode, 404);
});

test("notifies technician when customer cancels a request", async () => {
  for (const status of ["PENDING", "ACCEPTED"]) {
    const requestId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();
    const technicianUserId = new mongoose.Types.ObjectId();
    const technicianProfileId = new mongoose.Types.ObjectId();

    const notifications = [];

    Notification.create = async (data) => {
      notifications.push(data);
      return data;
    };

    ServiceRequest.findOneAndUpdate = (filter) => {
      assert.ok(filter.status.$in.includes(status));
      assert.equal(filter.customerId, customerId);

      return mockQuery({
        _id: requestId,
        status: "CANCELLED",
        technicianId: {
          _id: technicianProfileId,
          userId: { _id: technicianUserId },
        },
      });
    };

    const response = createResponse();

    await cancelServiceRequest(
      {
        params: { id: String(requestId) },
        body: { reason: "Plans changed" },
        user: {
          _id: customerId,
          role: "CUSTOMER",
        },
      },
      response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(notifications.length, 1);
    assert.equal(String(notifications[0].recipientId), String(technicianUserId));
    assert.equal(String(notifications[0].requestId), String(requestId));
    assert.equal(notifications[0].title, "Service Request Cancelled");
    assert.equal(notifications[0].eventType, "CANCELLED");
    assert.equal(notifications[0].isRead, false);
  }
});

test("does not notify when a status transition fails", async () => {
  const requestId = new mongoose.Types.ObjectId();
  const technicianUserId = new mongoose.Types.ObjectId();
  const technicianProfileId = new mongoose.Types.ObjectId();

  const notifications = [];

  Notification.create = async (data) => {
    notifications.push(data);
    return data;
  };

  TechnicianProfile.findOne = () =>
    mockQuery({ _id: technicianProfileId });

  ServiceRequest.findOneAndUpdate = () =>
    mockQuery(null);

  ServiceRequest.findById = () =>
    mockQuery({
      _id: requestId,
      technicianId: technicianProfileId,
      status: "PENDING",
    });

  const response = createResponse();

  await updateRequestStatus(
    {
      params: { id: String(requestId) },
      body: { status: "COMPLETED" },
      user: {
        _id: technicianUserId,
        role: "TECHNICIAN",
      },
    },
    response
  );

  assert.equal(response.statusCode, 409);
  assert.equal(notifications.length, 0);
});
