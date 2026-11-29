const express = require("express");
const router = express.Router();

const {
  searchTechnicians,
} = require("../controllers/technicianSearchController");

// Public: visitors can browse technicians before creating an account
router.get("/", searchTechnicians);

module.exports = router;
