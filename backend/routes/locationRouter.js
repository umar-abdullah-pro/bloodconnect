const express = require("express");

const protect = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/securityMiddleware");
const {
  searchLocation,
  reverseSearchLocation,
} = require("../controllers/locationController");

const locationRouter = express.Router();

const locationRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many location lookups, please slow down",
});

locationRouter.post("/search", protect, locationRateLimiter, searchLocation);
locationRouter.post("/reverse", protect, locationRateLimiter, reverseSearchLocation);

module.exports = locationRouter;
