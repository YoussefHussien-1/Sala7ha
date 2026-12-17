const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");
const {
  updateRequestStatus,
} = require("../controllers/serviceRequestController");

const originalMethods = {
  serviceFindOneAndUpdate: ServiceRequest.findOneAndUpdate,
  serviceFindById: ServiceRequest.findById,
  technicianFindOne: TechnicianProfile.findOne,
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
}

test.afterEach(restoreModels);

test("technician status update writes the next state and its timestamp atomically", async () => {
  const requestId = new mongoose.Types.ObjectId();
  const technicianUserId = new mongoose.Types.ObjectId();
  const technicianProfileId = new mongoose.Types.ObjectId();
  const updatedRequest = { _id: requestId, status: "IN_PROGRESS" };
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
    response
  );

  assert.equal(response.statusCode, 200);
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
    response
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
    response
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
    response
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
  ServiceRequest.findById = () => mockQuery({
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
    response
  );

  assert.equal(response.statusCode, 403);
});

