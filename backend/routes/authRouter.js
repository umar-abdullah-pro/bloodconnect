const express = require("express");

const { registerUser, loginUser, getCurrentUser, logoutUser } = require("../controllers/authController");
const protect = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/securityMiddleware");

const authRouter = express.Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many authentication attempts, please try again later",
  keyGenerator: (req) => req.ip,
});

authRouter.post("/register", authRateLimiter, registerUser);
authRouter.post("/login", authRateLimiter, loginUser);
authRouter.get("/me", protect, getCurrentUser);
authRouter.post("/logout", protect, logoutUser);

module.exports = authRouter;