const SERVICE_REQUEST_STATUSES = Object.freeze([
  "PENDING",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
]);

// A technician can only move a request to the next valid state.
// The current status is checked again in the database update to avoid races.
const TECHNICIAN_STATUS_TRANSITIONS = Object.freeze({
  ACCEPTED: Object.freeze({ from: "PENDING", timestampField: "acceptedAt" }),
  REJECTED: Object.freeze({ from: "PENDING", timestampField: "rejectedAt" }),
  IN_PROGRESS: Object.freeze({ from: "ACCEPTED", timestampField: "startedAt" }),
  COMPLETED: Object.freeze({ from: "IN_PROGRESS", timestampField: "completedAt" }),
});

function getTechnicianTransition(nextStatus) {
  return TECHNICIAN_STATUS_TRANSITIONS[nextStatus] || null;
}

function isTechnicianTransitionAllowed(currentStatus, nextStatus) {
  const transition = getTechnicianTransition(nextStatus);
  return Boolean(transition && transition.from === currentStatus);
}

module.exports = {
  SERVICE_REQUEST_STATUSES,
  TECHNICIAN_STATUS_TRANSITIONS,
  getTechnicianTransition,
  isTechnicianTransitionAllowed,
};
