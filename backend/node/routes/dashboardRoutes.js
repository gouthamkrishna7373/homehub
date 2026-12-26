const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");
const { homeDashboard } = require("../controllers/dashboardController");

const router = express.Router();
router.get("/home-owner", authenticate, authorize("home_owner", "admin"), homeDashboard);

module.exports = router;
