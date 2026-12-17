const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");
const Notification = require("../models/Notification");
const {
  updateRequestStatus,
  createServiceRequest,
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

  assert.equal(createdNotifications[0].recipientId, customerId);

  assert.equal(createdNotifications[1].recipientId, technicianUserId);

  assert.equal(createdNotifications[0].requestId, requestId);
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
    assert.equal(notifications[0].recipientId, customerId);

    if (scenario.count === 2) {
      assert.equal(notifications[1].recipientId, technicianUserId);
    }

    for (const notification of notifications) {
      assert.equal(notification.requestId, requestId);
      assert.equal(notification.message, scenario.message);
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
  assert.equal(notifications[0].recipientId, technicianUserId);
  assert.equal(notifications[0].requestId, requestId);
  assert.equal(notifications[0].title, "New Service Request");
  assert.equal(notifications[0].isRead, false);
});
