const test = require("node:test");
const assert = require("node:assert/strict");
const {
  SERVICE_REQUEST_STATUSES,
  TECHNICIAN_STATUS_TRANSITIONS,
  getTechnicianTransition,
  isTechnicianTransitionAllowed,
} = require("../utils/serviceRequestLifecycle");

test("service request statuses include the complete lifecycle", () => {
  assert.deepEqual(SERVICE_REQUEST_STATUSES, [
    "PENDING",
    "ACCEPTED",
    "IN_PROGRESS",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
  ]);
});

test("technician can accept or reject only a pending request", () => {
  assert.equal(isTechnicianTransitionAllowed("PENDING", "ACCEPTED"), true);
  assert.equal(isTechnicianTransitionAllowed("PENDING", "REJECTED"), true);
  assert.equal(isTechnicianTransitionAllowed("ACCEPTED", "REJECTED"), false);
});

test("technician can start an accepted request and complete an in-progress request", () => {
  assert.equal(isTechnicianTransitionAllowed("ACCEPTED", "IN_PROGRESS"), true);
  assert.equal(isTechnicianTransitionAllowed("IN_PROGRESS", "COMPLETED"), true);
});

test("technician cannot skip, repeat, or restart terminal lifecycle states", () => {
  const invalidTransitions = [
    ["PENDING", "IN_PROGRESS"],
    ["PENDING", "COMPLETED"],
    ["ACCEPTED", "COMPLETED"],
    ["IN_PROGRESS", "ACCEPTED"],
    ["IN_PROGRESS", "REJECTED"],
    ["COMPLETED", "IN_PROGRESS"],
    ["REJECTED", "ACCEPTED"],
    ["CANCELLED", "IN_PROGRESS"],
    ["PENDING", "CANCELLED"],
  ];

  for (const [currentStatus, nextStatus] of invalidTransitions) {
    assert.equal(
      isTechnicianTransitionAllowed(currentStatus, nextStatus),
      false,
      `${currentStatus} should not transition to ${nextStatus}`
    );
  }
});

test("technician transition rules define the expected previous status and timestamp", () => {
  assert.deepEqual(TECHNICIAN_STATUS_TRANSITIONS, {
    ACCEPTED: { from: "PENDING", timestampField: "acceptedAt" },
    REJECTED: { from: "PENDING", timestampField: "rejectedAt" },
    IN_PROGRESS: { from: "ACCEPTED", timestampField: "startedAt" },
    COMPLETED: { from: "IN_PROGRESS", timestampField: "completedAt" },
  });
  assert.equal(getTechnicianTransition("IN_PROGRESS").timestampField, "startedAt");
  assert.equal(getTechnicianTransition("CANCELLED"), null);
  assert.equal(getTechnicianTransition("UNKNOWN"), null);
});
