const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");

const {
  getCustomerStatistics,
  getTechnicianStatistics,
} = require("../controllers/dashboardController");

const originalMethods = {
  countDocuments: ServiceRequest.countDocuments,
  technicianFindOne: TechnicianProfile.findOne,
};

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

test.afterEach(() => {
  ServiceRequest.countDocuments = originalMethods.countDocuments;
  TechnicianProfile.findOne = originalMethods.technicianFindOne;
});

test("customer receives only their own request statistics", async () => {
  const customerId = new mongoose.Types.ObjectId();

  const counts = {
    PENDING: 3,
    ACCEPTED: 2,
    IN_PROGRESS: 1,
    COMPLETED: 5,
    REJECTED: 2,
    CANCELLED: 1,
  };

  const filters = [];

  ServiceRequest.countDocuments = async (filter) => {
    filters.push(filter);
    return filter.status ? counts[filter.status] : 14;
  };

  const response = createResponse();

  await getCustomerStatistics(
    { user: { _id: customerId, role: "CUSTOMER" } },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    success: true,
    statistics: {
      total: 14,
      pending: 3,
      accepted: 2,
      inProgress: 1,
      completed: 5,
      rejected: 2,
      cancelled: 1,
    },
  });

  assert.equal(filters.length, 7);

  for (const filter of filters) {
    assert.equal(filter.customerId, customerId);
  }
});

test("technician receives only their assigned request statistics", async () => {
  const userId = new mongoose.Types.ObjectId();
  const profileId = new mongoose.Types.ObjectId();

  const counts = {
    PENDING: 2,
    ACCEPTED: 3,
    IN_PROGRESS: 4,
    COMPLETED: 6,
    REJECTED: 2,
    CANCELLED: 1,
  };

  const filters = [];
  let profileFilter;

  TechnicianProfile.findOne = async (filter) => {
    profileFilter = filter;
    return { _id: profileId };
  };

  ServiceRequest.countDocuments = async (filter) => {
    filters.push(filter);
    return filter.status ? counts[filter.status] : 18;
  };

  const response = createResponse();

  await getTechnicianStatistics(
    { user: { _id: userId, role: "TECHNICIAN" } },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(profileFilter.userId, userId);

  assert.deepEqual(response.body, {
    success: true,
    statistics: {
      total: 18,
      pending: 2,
      accepted: 3,
      inProgress: 4,
      completed: 6,
      rejected: 2,
      cancelled: 1,
    },
  });

  assert.equal(filters.length, 7);

  for (const filter of filters) {
    assert.equal(filter.technicianId, profileId);
  }
});

test("technician cannot access customer statistics", async () => {
  const response = createResponse();

  await getCustomerStatistics(
    { user: { role: "TECHNICIAN" } },
    response
  );

  assert.equal(response.statusCode, 403);
});

test("customer cannot access technician statistics", async () => {
  const response = createResponse();

  await getTechnicianStatistics(
    { user: { role: "CUSTOMER" } },
    response
  );

  assert.equal(response.statusCode, 403);
});

test("missing technician profile returns 404", async () => {
  TechnicianProfile.findOne = async () => null;

  const response = createResponse();

  await getTechnicianStatistics(
    {
      user: {
        _id: new mongoose.Types.ObjectId(),
        role: "TECHNICIAN",
      },
    },
    response
  );

  assert.equal(response.statusCode, 404);
});

test("customer with no requests receives zero statistics", async () => {
  ServiceRequest.countDocuments = async () => 0;

  const response = createResponse();

  await getCustomerStatistics(
    {
      user: {
        _id: new mongoose.Types.ObjectId(),
        role: "CUSTOMER",
      },
    },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.statistics, {
    total: 0,
    pending: 0,
    accepted: 0,
    inProgress: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
  });
});

test("customer statistics handles database errors", async (t) => {
  t.mock.method(console, "error", () => {});

  ServiceRequest.countDocuments = async () => {
    throw new Error("Database error");
  };

  const response = createResponse();

  await getCustomerStatistics(
    {
      user: {
        _id: new mongoose.Types.ObjectId(),
        role: "CUSTOMER",
      },
    },
    response
  );

  assert.equal(response.statusCode, 500);
});

test("technician statistics handles database errors", async (t) => {
  t.mock.method(console, "error", () => {});

  TechnicianProfile.findOne = async () => {
    throw new Error("Database error");
  };

  const response = createResponse();

  await getTechnicianStatistics(
    {
      user: {
        _id: new mongoose.Types.ObjectId(),
        role: "TECHNICIAN",
      },
    },
    response
  );

  assert.equal(response.statusCode, 500);
});
