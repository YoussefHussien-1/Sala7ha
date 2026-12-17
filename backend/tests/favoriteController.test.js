const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Favorite = require("../models/Favorite");
const TechnicianProfile = require("../models/TechnicianProfile");
const {
  getFavorites,
  addFavorite,
  removeFavorite,
} = require("../controllers/favoriteController");

const originalMethods = {
  favoriteCreate: Favorite.create,
  favoriteDeleteOne: Favorite.deleteOne,
  favoriteFind: Favorite.find,
  technicianFindById: TechnicianProfile.findById,
};

test.afterEach(() => {
  Favorite.create = originalMethods.favoriteCreate;
  Favorite.deleteOne = originalMethods.favoriteDeleteOne;
  Favorite.find = originalMethods.favoriteFind;
  TechnicianProfile.findById = originalMethods.technicianFindById;
});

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
    lean() {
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

const newId = () => new mongoose.Types.ObjectId();
const customer = () => ({ _id: newId(), role: "CUSTOMER" });

function technicianProfile(name, overrides = {}) {
  return {
    _id: newId(),
    userId: { _id: newId(), name, area: "Cairo" },
    specialty: "Plumbing",
    experienceYears: 4,
    bio: "",
    services: [{ _id: newId(), name: "Leak repair", price: 250 }],
    isAvailable: true,
    ...overrides,
  };
}

// An in-memory stand-in for the favorites collection. Like the real unique
// index on (customerId, technicianId), it rejects a duplicate with code 11000.
function installFavoriteStore(technicians = []) {
  const profiles = new Map(technicians.map((profile) => [String(profile._id), profile]));
  const rows = [];
  const calls = { create: 0, findById: 0, findFilters: [] };
  // Like a MongoDB filter, only the fields present in the filter are compared.
  const matches = (row, filter) =>
    Object.entries(filter).every(([field, value]) => String(row[field]) === String(value));

  TechnicianProfile.findById = (id) => {
    calls.findById += 1;
    return mockQuery(profiles.get(String(id)) || null);
  };

  Favorite.create = async ({ customerId, technicianId }) => {
    calls.create += 1;
    if (rows.some((row) => matches(row, { customerId, technicianId }))) {
      const error = new Error("E11000 duplicate key error");
      error.code = 11000;
      throw error;
    }
    const row = {
      _id: newId(),
      customerId,
      technicianId,
      createdAt: new Date(Date.now() + rows.length),
    };
    rows.push(row);
    return row;
  };

  Favorite.deleteOne = async (filter) => {
    const index = rows.findIndex((row) => matches(row, filter));
    if (index === -1) return { deletedCount: 0 };
    rows.splice(index, 1);
    return { deletedCount: 1 };
  };

  Favorite.find = (filter) => {
    calls.findFilters.push(filter);
    const owned = rows
      .filter((row) => matches(row, filter))
      .sort((first, second) => second.createdAt - first.createdAt)
      .map((row) => ({
        ...row,
        technicianId: profiles.get(String(row.technicianId)) || null,
      }));
    return mockQuery(owned);
  };

  return { rows, calls, profiles };
}

const add = async (user, body) => {
  const response = createResponse();
  await addFavorite({ user, body }, response);
  return response;
};

const remove = async (user, technicianId) => {
  const response = createResponse();
  await removeFavorite({ user, params: { technicianId: String(technicianId) } }, response);
  return response;
};

const list = async (user, query = {}) => {
  const response = createResponse();
  await getFavorites({ user, query }, response);
  return response;
};

test("customer can add a technician to favorites", async () => {
  const technician = technicianProfile("Omar");
  const { rows } = installFavoriteStore([technician]);
  const signedIn = customer();

  const response = await add(signedIn, { technicianId: String(technician._id) });

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.success, true);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].customerId, signedIn._id);
  assert.equal(String(rows[0].technicianId), String(technician._id));
  assert.equal(String(response.body.favorite.technicianId), String(technician._id));
  assert.equal(response.body.favorite.technician.name, "Omar");
  assert.equal(response.body.favorite.technician.startingPrice, 250);
});

test("add favorite saves for the signed-in customer, not a customerId from the body", async () => {
  const technician = technicianProfile("Omar");
  const { rows } = installFavoriteStore([technician]);
  const signedIn = customer();
  const otherCustomerId = newId();

  const response = await add(signedIn, {
    technicianId: String(technician._id),
    customerId: String(otherCustomerId),
  });

  assert.equal(response.statusCode, 201);
  assert.equal(rows[0].customerId, signedIn._id);
});

test("adding the same technician twice is rejected as a duplicate", async () => {
  const technician = technicianProfile("Omar");
  const { rows } = installFavoriteStore([technician]);
  const signedIn = customer();

  const first = await add(signedIn, { technicianId: String(technician._id) });
  const second = await add(signedIn, { technicianId: String(technician._id) });

  assert.equal(first.statusCode, 201);
  assert.equal(second.statusCode, 409);
  assert.equal(second.body.success, false);
  assert.match(second.body.message, /already in your favorites/);
  assert.equal(rows.length, 1);
});

test("two customers can each save the same technician", async () => {
  const technician = technicianProfile("Omar");
  const { rows } = installFavoriteStore([technician]);

  assert.equal((await add(customer(), { technicianId: String(technician._id) })).statusCode, 201);
  assert.equal((await add(customer(), { technicianId: String(technician._id) })).statusCode, 201);
  assert.equal(rows.length, 2);
});

test("add favorite rejects missing and invalid technician IDs before any database access", async () => {
  const { calls } = installFavoriteStore();

  for (const technicianId of [undefined, null, "", "not-an-id", "z".repeat(24), 42, { $ne: null }]) {
    const response = await add(customer(), { technicianId });
    assert.equal(response.statusCode, 400, `expected ${JSON.stringify(technicianId)} to be rejected`);
    assert.equal(response.body.success, false);
  }

  const noBody = createResponse();
  await addFavorite({ user: customer() }, noBody);
  assert.equal(noBody.statusCode, 400);

  assert.equal(calls.findById, 0);
  assert.equal(calls.create, 0);
});

test("add favorite returns not found for an unknown technician", async () => {
  const { calls, rows } = installFavoriteStore();

  const response = await add(customer(), { technicianId: String(newId()) });

  assert.equal(response.statusCode, 404);
  assert.equal(calls.create, 0);
  assert.equal(rows.length, 0);
});

test("add favorite returns not found when the technician's account no longer exists", async () => {
  const orphan = technicianProfile("Ghost", { userId: null });
  const { calls } = installFavoriteStore([orphan]);

  const response = await add(customer(), { technicianId: String(orphan._id) });

  assert.equal(response.statusCode, 404);
  assert.equal(calls.create, 0);
});

test("add favorite returns a server error when saving fails unexpectedly", async () => {
  const technician = technicianProfile("Omar");
  installFavoriteStore([technician]);
  Favorite.create = async () => {
    throw new Error("connection lost");
  };
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const response = await add(customer(), { technicianId: String(technician._id) });
    assert.equal(response.statusCode, 500);
    assert.equal(response.body.success, false);
  } finally {
    console.error = originalConsoleError;
  }
});

test("customer can remove a saved technician", async () => {
  const technician = technicianProfile("Omar");
  const { rows } = installFavoriteStore([technician]);
  const signedIn = customer();
  await add(signedIn, { technicianId: String(technician._id) });

  const response = await remove(signedIn, technician._id);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.technicianId, String(technician._id));
  assert.equal(rows.length, 0);
});

test("remove favorite deletes using the signed-in customer as the owner", async () => {
  const signedIn = customer();
  const technicianId = String(newId());
  let capturedFilter;
  Favorite.deleteOne = async (filter) => {
    capturedFilter = filter;
    return { deletedCount: 1 };
  };

  const response = await remove(signedIn, technicianId);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(capturedFilter, { customerId: signedIn._id, technicianId });
});

test("removing a technician that is not saved returns not found", async () => {
  installFavoriteStore([technicianProfile("Omar")]);

  const response = await remove(customer(), newId());

  assert.equal(response.statusCode, 404);
  assert.match(response.body.message, /not in your favorites/);
});

test("customer cannot remove another customer's favorite", async () => {
  const technician = technicianProfile("Omar");
  const { rows } = installFavoriteStore([technician]);
  const owner = customer();
  const intruder = customer();
  await add(owner, { technicianId: String(technician._id) });

  const response = await remove(intruder, technician._id);

  assert.equal(response.statusCode, 404);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].customerId, owner._id);
});

test("remove favorite rejects invalid technician IDs", async () => {
  let deleteCalled = false;
  Favorite.deleteOne = async () => {
    deleteCalled = true;
    return { deletedCount: 0 };
  };

  const response = await remove(customer(), "not-an-id");

  assert.equal(response.statusCode, 400);
  assert.equal(deleteCalled, false);
});

test("customers list only their own favorites, newest first", async () => {
  const first = technicianProfile("Omar");
  const second = technicianProfile("Mona", { isAvailable: false });
  const othersPick = technicianProfile("Karim");
  const { calls } = installFavoriteStore([first, second, othersPick]);
  const signedIn = customer();
  const otherCustomer = customer();

  await add(signedIn, { technicianId: String(first._id) });
  await add(signedIn, { technicianId: String(second._id) });
  await add(otherCustomer, { technicianId: String(othersPick._id) });

  // A customerId in the query string must not change whose favorites are read.
  const response = await list(signedIn, { customerId: String(otherCustomer._id) });

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.count, 2);
  assert.deepEqual(
    response.body.favorites.map((favorite) => favorite.technician.name),
    ["Mona", "Omar"]
  );
  assert.deepEqual(calls.findFilters.at(-1), { customerId: signedIn._id });
  assert.equal(response.body.favorites[0].technician.isAvailable, false);
});

test("favorites list returns the technician card summary without private contact details", async () => {
  const technician = technicianProfile("Omar", {
    userId: { _id: newId(), name: "Omar", area: "Cairo", phone: "01012345678", email: "omar@example.com" },
  });
  installFavoriteStore([technician]);
  const signedIn = customer();
  await add(signedIn, { technicianId: String(technician._id) });

  const response = await list(signedIn);
  const summary = response.body.favorites[0].technician;

  assert.deepEqual(Object.keys(summary).sort(), [
    "area",
    "bio",
    "experienceYears",
    "id",
    "isAvailable",
    "name",
    "services",
    "specialty",
    "startingPrice",
  ]);
  assert.equal(String(summary.id), String(technician._id));
});

test("favorites list skips technicians whose profile or account was removed", async () => {
  const kept = technicianProfile("Omar");
  const removedAccount = technicianProfile("Ghost");
  const { profiles } = installFavoriteStore([kept, removedAccount]);
  const signedIn = customer();
  await add(signedIn, { technicianId: String(kept._id) });
  await add(signedIn, { technicianId: String(removedAccount._id) });

  profiles.set(String(removedAccount._id), { ...removedAccount, userId: null });
  const withMissingAccount = await list(signedIn);
  assert.equal(withMissingAccount.body.count, 1);

  profiles.delete(String(removedAccount._id));
  const withMissingProfile = await list(signedIn);
  assert.equal(withMissingProfile.body.count, 1);
  assert.equal(withMissingProfile.body.favorites[0].technician.name, "Omar");
});

test("an empty favorites list is returned as an empty array", async () => {
  installFavoriteStore();

  const response = await list(customer());

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.count, 0);
  assert.deepEqual(response.body.favorites, []);
});

test("favorites list returns a server error when the database fails", async () => {
  Favorite.find = () => mockQuery(Promise.reject(new Error("connection lost")));
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const response = await list(customer());
    assert.equal(response.statusCode, 500);
    assert.equal(response.body.success, false);
  } finally {
    console.error = originalConsoleError;
  }
});

test("technicians cannot list, add, or remove favorites", async () => {
  const { calls } = installFavoriteStore();
  const technicianUser = { _id: newId(), role: "TECHNICIAN" };

  assert.equal((await list(technicianUser)).statusCode, 403);
  assert.equal((await add(technicianUser, { technicianId: String(newId()) })).statusCode, 403);
  assert.equal((await remove(technicianUser, newId())).statusCode, 403);
  assert.equal(calls.findFilters.length, 0);
  assert.equal(calls.create, 0);
});
