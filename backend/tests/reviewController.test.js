const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Review = require("../models/Review");
const ServiceRequest = require("../models/ServiceRequest");
const TechnicianProfile = require("../models/TechnicianProfile");
const {
  createReview,
  getMyReviews,
  getTechnicianReviews,
  getReceivedReviews,
  toReviewerName,
} = require("../controllers/reviewController");

const originalMethods = {
  reviewCreate: Review.create,
  reviewFind: Review.find,
  reviewAggregate: Review.aggregate,
  requestFindById: ServiceRequest.findById,
  profileFindOne: TechnicianProfile.findOne,
};

test.afterEach(() => {
  Review.create = originalMethods.reviewCreate;
  Review.find = originalMethods.reviewFind;
  Review.aggregate = originalMethods.reviewAggregate;
  ServiceRequest.findById = originalMethods.requestFindById;
  TechnicianProfile.findOne = originalMethods.profileFindOne;
});

function mockQuery(value) {
  return {
    populate() { return this; },
    select() { return this; },
    sort() { return this; },
    limit() { return this; },
    lean() { return this; },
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

const newId = () => new mongoose.Types.ObjectId();
const customer = (name = "Sara Ahmed") => ({ _id: newId(), role: "CUSTOMER", name });
const serviceRequest = (owner, technicianId, status = "COMPLETED") => ({
  _id: newId(),
  customerId: owner._id,
  technicianId,
  status,
});

// An in-memory stand-in for the reviews collection. Like the real unique index
// on serviceRequestId, it rejects a second review of a request with code 11000.
function installReviewStore({ requests = [], users = [] } = {}) {
  const requestsById = new Map(requests.map((request) => [String(request._id), request]));
  const usersById = new Map(users.map((user) => [String(user._id), { _id: user._id, name: user.name }]));
  const rows = [];
  const calls = { findById: 0, create: 0, findFilters: [] };
  const matches = (row, filter) =>
    Object.entries(filter).every(([field, value]) => String(row[field]) === String(value));

  ServiceRequest.findById = (id) => {
    calls.findById += 1;
    return mockQuery(requestsById.get(String(id)) || null);
  };

  Review.create = async (doc) => {
    calls.create += 1;
    if (rows.some((row) => String(row.serviceRequestId) === String(doc.serviceRequestId))) {
      const error = new Error("E11000 duplicate key error");
      error.code = 11000;
      throw error;
    }
    const row = { _id: newId(), ...doc, createdAt: new Date(Date.now() + rows.length) };
    rows.push(row);
    return row;
  };

  Review.find = (filter) => {
    calls.findFilters.push(filter);
    const found = rows
      .filter((row) => matches(row, filter))
      .sort((first, second) => second.createdAt - first.createdAt)
      .map((row) => ({ ...row, customerId: usersById.get(String(row.customerId)) || null }));
    return mockQuery(found);
  };

  Review.aggregate = async (pipeline) => {
    const ids = pipeline[0].$match.technicianId.$in.map(String);
    const groups = new Map();
    for (const row of rows.filter((item) => ids.includes(String(item.technicianId)))) {
      const group = groups.get(String(row.technicianId)) || { _id: row.technicianId, total: 0, reviewCount: 0 };
      group.total += row.rating;
      group.reviewCount += 1;
      groups.set(String(row.technicianId), group);
    }
    return [...groups.values()].map((group) => ({
      _id: group._id,
      averageRating: group.total / group.reviewCount,
      reviewCount: group.reviewCount,
    }));
  };

  return { rows, calls };
}

const submit = async (user, body) => {
  const response = createResponse();
  await createReview({ user, body }, response);
  return response;
};

const listForTechnician = async (user, technicianId) => {
  const response = createResponse();
  await getTechnicianReviews({ user, params: { technicianId: String(technicianId) } }, response);
  return response;
};

const listMine = async (user, query = {}) => {
  const response = createResponse();
  await getMyReviews({ user, query }, response);
  return response;
};

test("owner of a completed request can review its technician", async () => {
  const owner = customer();
  const technicianId = newId();
  const request = serviceRequest(owner, technicianId);
  const { rows } = installReviewStore({ requests: [request] });

  const response = await submit(owner, {
    serviceRequestId: String(request._id),
    rating: 4,
    comment: "  On time and tidy.  ",
  });

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.success, true);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].customerId, owner._id);
  assert.equal(rows[0].technicianId, technicianId);
  assert.equal(rows[0].rating, 4);
  assert.equal(rows[0].comment, "On time and tidy.");
  assert.equal(String(response.body.review.serviceRequestId), String(request._id));
});

test("review uses the request's technician and the signed-in customer, not IDs from the body", async () => {
  const owner = customer();
  const technicianId = newId();
  const request = serviceRequest(owner, technicianId);
  const { rows } = installReviewStore({ requests: [request] });

  const response = await submit(owner, {
    serviceRequestId: String(request._id),
    rating: 5,
    technicianId: String(newId()),
    customerId: String(newId()),
  });

  assert.equal(response.statusCode, 201);
  assert.equal(rows[0].technicianId, technicianId);
  assert.equal(rows[0].customerId, owner._id);
});

test("a customer cannot review another customer's request", async () => {
  const owner = customer();
  const intruder = customer("Other Customer");
  const request = serviceRequest(owner, newId());
  const { calls } = installReviewStore({ requests: [request] });

  const response = await submit(intruder, { serviceRequestId: String(request._id), rating: 1 });

  assert.equal(response.statusCode, 403);
  assert.equal(calls.create, 0);
});

test("requests that are not completed cannot be reviewed", async () => {
  for (const status of ["PENDING", "ACCEPTED", "IN_PROGRESS", "REJECTED", "CANCELLED"]) {
    const owner = customer();
    const request = serviceRequest(owner, newId(), status);
    const { calls } = installReviewStore({ requests: [request] });

    const response = await submit(owner, { serviceRequestId: String(request._id), rating: 5 });

    assert.equal(response.statusCode, 409, `expected ${status} to be rejected`);
    assert.equal(response.body.currentStatus, status);
    assert.equal(calls.create, 0);
  }
});

test("reviewing a request that does not exist returns not found", async () => {
  const { calls } = installReviewStore();

  const response = await submit(customer(), { serviceRequestId: String(newId()), rating: 5 });

  assert.equal(response.statusCode, 404);
  assert.equal(calls.create, 0);
});

test("a request can be reviewed only once", async () => {
  const owner = customer();
  const request = serviceRequest(owner, newId());
  const { rows } = installReviewStore({ requests: [request] });

  const first = await submit(owner, { serviceRequestId: String(request._id), rating: 5 });
  const second = await submit(owner, { serviceRequestId: String(request._id), rating: 1 });

  assert.equal(first.statusCode, 201);
  assert.equal(second.statusCode, 409);
  assert.match(second.body.message, /already reviewed/);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].rating, 5);
});

test("the same customer can review each completed request separately", async () => {
  const owner = customer();
  const technicianId = newId();
  const firstRequest = serviceRequest(owner, technicianId);
  const secondRequest = serviceRequest(owner, technicianId);
  const { rows } = installReviewStore({ requests: [firstRequest, secondRequest] });

  assert.equal((await submit(owner, { serviceRequestId: String(firstRequest._id), rating: 4 })).statusCode, 201);
  assert.equal((await submit(owner, { serviceRequestId: String(secondRequest._id), rating: 2 })).statusCode, 201);
  assert.equal(rows.length, 2);
});

test("ratings must be whole numbers from 1 to 5", async () => {
  const owner = customer();
  const request = serviceRequest(owner, newId());
  const { calls } = installReviewStore({ requests: [request] });

  for (const rating of [0, 6, -1, 3.5, "5", null, undefined, Number.NaN, Number.POSITIVE_INFINITY, true]) {
    const response = await submit(owner, { serviceRequestId: String(request._id), rating });
    assert.equal(response.statusCode, 400, `expected rating ${String(rating)} to be rejected`);
    assert.match(response.body.message, /whole number from 1 to 5/);
  }

  assert.equal(calls.findById, 0, "invalid ratings are rejected before any database access");
  assert.equal(calls.create, 0);
});

test("ratings of 1 and 5 are accepted", async () => {
  for (const rating of [1, 5]) {
    const owner = customer();
    const request = serviceRequest(owner, newId());
    const { rows } = installReviewStore({ requests: [request] });

    const response = await submit(owner, { serviceRequestId: String(request._id), rating });

    assert.equal(response.statusCode, 201);
    assert.equal(rows[0].rating, rating);
  }
});

test("review comments are optional, trimmed, and limited to 500 characters", async () => {
  const owner = customer();

  const cases = [
    { comment: undefined, status: 201, stored: "" },
    { comment: null, status: 201, stored: "" },
    { comment: "   ", status: 201, stored: "" },
    { comment: "x".repeat(500), status: 201, stored: "x".repeat(500) },
    { comment: "x".repeat(501), status: 400 },
    { comment: 42, status: 400 },
    { comment: ["Great"], status: 400 },
  ];

  for (const { comment, status, stored } of cases) {
    const request = serviceRequest(owner, newId());
    const { rows } = installReviewStore({ requests: [request] });

    const response = await submit(owner, { serviceRequestId: String(request._id), rating: 3, comment });

    assert.equal(response.statusCode, status, `comment ${JSON.stringify(comment)?.slice(0, 20)}`);
    if (status === 201) assert.equal(rows[0].comment, stored);
    else assert.equal(rows.length, 0);
  }
});

test("review submission rejects missing or invalid service request IDs", async () => {
  const { calls } = installReviewStore();

  for (const serviceRequestId of [undefined, "", "not-an-id", 42, { $ne: null }]) {
    const response = await submit(customer(), { serviceRequestId, rating: 5 });
    assert.equal(response.statusCode, 400);
  }

  const noBody = createResponse();
  await createReview({ user: customer() }, noBody);
  assert.equal(noBody.statusCode, 400);
  assert.equal(calls.findById, 0);
});

test("technicians cannot submit reviews or list customer reviews", async () => {
  const { calls } = installReviewStore();
  const technicianUser = { _id: newId(), role: "TECHNICIAN" };

  assert.equal((await submit(technicianUser, { serviceRequestId: String(newId()), rating: 5 })).statusCode, 403);
  assert.equal((await listMine(technicianUser)).statusCode, 403);
  assert.equal(calls.findById, 0);
  assert.equal(calls.findFilters.length, 0);
});

test("review submission returns a server error when saving fails unexpectedly", async () => {
  const owner = customer();
  const request = serviceRequest(owner, newId());
  installReviewStore({ requests: [request] });
  Review.create = async () => {
    throw new Error("connection lost");
  };
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const response = await submit(owner, { serviceRequestId: String(request._id), rating: 5 });
    assert.equal(response.statusCode, 500);
  } finally {
    console.error = originalConsoleError;
  }
});

test("customers list only their own reviews", async () => {
  const owner = customer();
  const other = customer("Other Customer");
  const ownRequest = serviceRequest(owner, newId());
  const otherRequest = serviceRequest(other, newId());
  const { calls } = installReviewStore({ requests: [ownRequest, otherRequest] });
  await submit(owner, { serviceRequestId: String(ownRequest._id), rating: 4 });
  await submit(other, { serviceRequestId: String(otherRequest._id), rating: 2 });

  // A customerId in the query string must not change whose reviews are read.
  const response = await listMine(owner, { customerId: String(other._id) });

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.count, 1);
  assert.equal(String(response.body.reviews[0].serviceRequestId), String(ownRequest._id));
  assert.deepEqual(calls.findFilters.at(-1), { customerId: owner._id });
});

test("technician reviews include the rating summary and shortened reviewer names", async () => {
  const technicianId = newId();
  const first = customer("Sara Ahmed Hassan");
  const second = customer("Omar Khaled");
  const firstRequest = serviceRequest(first, technicianId);
  const secondRequest = serviceRequest(second, technicianId);
  const otherTechniciansRequest = serviceRequest(first, newId());
  installReviewStore({ requests: [firstRequest, secondRequest, otherTechniciansRequest], users: [first, second] });
  await submit(first, { serviceRequestId: String(firstRequest._id), rating: 5, comment: "Excellent" });
  await submit(second, { serviceRequestId: String(secondRequest._id), rating: 4 });
  await submit(first, { serviceRequestId: String(otherTechniciansRequest._id), rating: 1 });

  const response = await listForTechnician(customer(), technicianId);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.reviewCount, 2);
  assert.equal(response.body.averageRating, 4.5);
  assert.deepEqual(
    response.body.reviews.map((review) => [review.reviewerName, review.rating, review.comment]),
    [["Omar K.", 4, ""], ["Sara H.", 5, "Excellent"]]
  );
  assert.deepEqual(Object.keys(response.body.reviews[0]).sort(), ["comment", "createdAt", "id", "rating", "reviewerName"]);
});

test("a technician with no reviews returns an empty list and no average", async () => {
  installReviewStore();

  const response = await listForTechnician(customer(), newId());

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.averageRating, null);
  assert.equal(response.body.reviewCount, 0);
  assert.deepEqual(response.body.reviews, []);
});

test("technician reviews reject an invalid technician ID", async () => {
  const { calls } = installReviewStore();

  const response = await listForTechnician(customer(), "not-an-id");

  assert.equal(response.statusCode, 400);
  assert.equal(calls.findFilters.length, 0);
});

// Maps technician user IDs to their profile, like TechnicianProfile.findOne({ userId }).
function installTechnicianProfiles(entries) {
  const profileByUser = new Map(entries.map(([user, profileId]) => [String(user._id), { _id: profileId }]));
  const lookups = [];
  TechnicianProfile.findOne = (filter) => {
    lookups.push(filter);
    return mockQuery(profileByUser.get(String(filter.userId)) || null);
  };
  return lookups;
}

const listReceived = async (user) => {
  const response = createResponse();
  await getReceivedReviews({ user, params: {}, query: {} }, response);
  return response;
};

test("technicians see the reviews they received with the request each belongs to", async () => {
  const technicianUser = { _id: newId(), role: "TECHNICIAN" };
  const profileId = newId();
  const otherProfileId = newId();
  const sara = customer("Sara Ahmed");
  const omar = customer("Omar Khaled");
  const saraRequest = serviceRequest(sara, profileId);
  const omarRequest = serviceRequest(omar, profileId);
  const otherTechniciansRequest = serviceRequest(sara, otherProfileId);
  installReviewStore({ requests: [saraRequest, omarRequest, otherTechniciansRequest], users: [sara, omar] });
  const lookups = installTechnicianProfiles([[technicianUser, profileId]]);
  await submit(sara, { serviceRequestId: String(saraRequest._id), rating: 5, comment: "Great" });
  await submit(omar, { serviceRequestId: String(omarRequest._id), rating: 2 });
  await submit(sara, { serviceRequestId: String(otherTechniciansRequest._id), rating: 1 });

  const response = await listReceived(technicianUser);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(lookups, [{ userId: technicianUser._id }]);
  assert.equal(response.body.reviewCount, 2);
  assert.equal(response.body.averageRating, 3.5);
  assert.deepEqual(
    response.body.reviews.map((review) => [String(review.serviceRequestId), review.reviewerName, review.rating]),
    [[String(omarRequest._id), "Omar K.", 2], [String(saraRequest._id), "Sara A.", 5]]
  );
  assert.equal(response.body.reviews[0].customerId, undefined);
});

test("a technician with no reviews gets no average and an empty list", async () => {
  const technicianUser = { _id: newId(), role: "TECHNICIAN" };
  installReviewStore();
  installTechnicianProfiles([[technicianUser, newId()]]);

  const response = await listReceived(technicianUser);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(
    { averageRating: response.body.averageRating, reviewCount: response.body.reviewCount, reviews: response.body.reviews },
    { averageRating: null, reviewCount: 0, reviews: [] }
  );
});

test("received reviews require a technician profile and a technician account", async () => {
  const { calls } = installReviewStore();
  installTechnicianProfiles([]);

  assert.equal((await listReceived({ _id: newId(), role: "TECHNICIAN" })).statusCode, 404);
  assert.equal((await listReceived(customer())).statusCode, 403);
  assert.equal(calls.findFilters.length, 0);
});

test("reviewer names never show more than a first name and last initial", () => {
  assert.equal(toReviewerName("Ahmed Mohamed Ali"), "Ahmed A.");
  assert.equal(toReviewerName("mona"), "mona");
  assert.equal(toReviewerName("  "), "Customer");
  assert.equal(toReviewerName(undefined), "Customer");
});
