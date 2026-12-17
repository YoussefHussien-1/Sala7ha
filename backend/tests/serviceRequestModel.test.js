const test = require("node:test");
const assert = require("node:assert/strict");
const ServiceRequest = require("../models/ServiceRequest");
const { SERVICE_REQUEST_STATUSES } = require("../utils/serviceRequestLifecycle");

test("service request model supports all Phase 2 statuses", () => {
  assert.deepEqual(
    ServiceRequest.schema.path("status").enumValues,
    SERVICE_REQUEST_STATUSES
  );
  assert.deepEqual(SERVICE_REQUEST_STATUSES, [
    "PENDING",
    "ACCEPTED",
    "IN_PROGRESS",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
  ]);
});

test("service request model defines technician lifecycle audit fields", () => {
  for (const field of [
    "acceptedAt",
    "rejectedAt",
    "startedAt",
    "completedAt",
  ]) {
    assert.ok(ServiceRequest.schema.path(field), `${field} should exist`);
  }
});
