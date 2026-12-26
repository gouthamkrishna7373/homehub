const express = require("express");
const rateLimit = require("express-rate-limit");
const { register, login, selectRole } = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

router.post("/register", register);
router.post("/login", loginLimiter, login);
router.post("/select-role", authenticate, selectRole);

module.exports = router;
