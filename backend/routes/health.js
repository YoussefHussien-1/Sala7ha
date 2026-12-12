const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const connectionStates = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

// Check API and MongoDB status
router.get("/health", (req, res) => {
  const databaseState = mongoose.connection.readyState;

  const isDatabaseConnected = databaseState === 1;

  return res.status(
    isDatabaseConnected ? 200 : 503
  ).json({
    success: isDatabaseConnected,

    service: "sala7ha-api",

    message: isDatabaseConnected
      ? "sala7ha API and MongoDB are connected."
      : "API is running, but MongoDB is not connected.",

    database: {
      status:
        connectionStates[databaseState] || "unknown",

      name: isDatabaseConnected
        ? mongoose.connection.name
        : null,
    },
  });
});

module.exports = router;