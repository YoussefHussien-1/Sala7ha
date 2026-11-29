const test = require("node:test");
const assert = require("node:assert/strict");

const { getSpecialtyPattern } = require("../constants/specialties");

test("returns a case-insensitive matcher for supported specialties", () => {
  const pattern = getSpecialtyPattern("Electrical");

  assert.ok(pattern instanceof RegExp);
  assert.match("electrician", pattern);
  assert.match("ELECTRICAL", pattern);
});

test("supports the configured Arabic specialty aliases", () => {
  const pattern = getSpecialtyPattern("Plumbing");

  assert.match("سباك", pattern);
  assert.match("plumber", pattern);
});

test("returns null for unsupported or malformed values", () => {
  assert.equal(getSpecialtyPattern("Unknown"), null);
  assert.equal(getSpecialtyPattern(""), null);
  assert.equal(getSpecialtyPattern("Electrical.*"), null);
});
