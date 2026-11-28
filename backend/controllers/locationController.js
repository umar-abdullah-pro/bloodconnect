const {
  geocodeLocation,
  reverseGeocodeLocation,
} = require("../services/geocodingService");
const { parseValidCoordinates } = require("../utils/validation");

const searchLocation = async (req, res) => {
  try {
    const { location } = req.body || {};

    if (typeof location !== "string" || location.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Location must be at least 2 characters",
      });
    }

    if (location.trim().length > 200) {
      return res.status(400).json({
        success: false,
        message: "Location query is too long",
      });
    }

    const results = await geocodeLocation(location.trim());

    return res.status(200).json({
      success: true,
      results,
    });
  } catch (error) {
    console.error("Location search error:", error);

    return res.status(500).json({
      success: false,
      message: "Location search failed",
    });
  }
};

const reverseSearchLocation = async (req, res) => {
  try {
    const { latitude, longitude } = req.body || {};

    const coords = parseValidCoordinates(latitude, longitude);
    if (!coords) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required",
      });
    }

    const result = await reverseGeocodeLocation(coords.lat, coords.lng);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Location could not be found",
      });
    }

    return res.status(200).json({
      success: true,
      locationName: result.formatted,
    });
  } catch (error) {
    console.error("Reverse location search error:", error);

    return res.status(500).json({
      success: false,
      message: "Location lookup failed",
    });
  }
};

module.exports = { searchLocation, reverseSearchLocation };
