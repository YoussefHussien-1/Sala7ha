const test = require("node:test");
const assert = require("node:assert/strict");

const { toTechnicianSummary } = require("../utils/technicianSummary");

const profile = (overrides = {}) => ({
  _id: "profile-1",
  userId: { name: "Omar", area: "cairo", phone: "01012345678", email: "omar@example.com" },
  specialty: "Plumbing",
  experienceYears: 3,
  services: [{ price: 300 }, { price: 150 }],
  isAvailable: true,
  ...overrides,
});

test("technician summary uses the lowest service price as the starting price", () => {
  const summary = toTechnicianSummary(profile());

  assert.equal(summary.startingPrice, 150);
  assert.equal(summary.area, "Cairo");
  assert.equal(summary.bio, "");
});

test("technician summary has no starting price when no services are listed", () => {
  assert.equal(toTechnicianSummary(profile({ services: [] })).startingPrice, null);
  assert.equal(toTechnicianSummary(profile({ services: undefined })).startingPrice, null);
});

test("technician summary reports availability and never exposes contact details", () => {
  const busy = toTechnicianSummary(profile({ isAvailable: false }));

  assert.equal(busy.isAvailable, false);
  assert.equal(busy.phone, undefined);
  assert.equal(busy.email, undefined);
});
