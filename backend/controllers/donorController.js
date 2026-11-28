const DonorProfile = require("../models/DonorProfile");
const {
  VALID_BLOOD_GROUPS,
  parseValidCoordinates,
} = require("../utils/validation");

const createDonorProfile = async (req, res) => {
  try {
    const {
      bloodGroup,
      latitude,
      longitude,
      locationName,
    } = req.body || {};

    // 1. Check required fields
    if (
      !bloodGroup ||
      latitude === undefined ||
      longitude === undefined ||
      typeof locationName !== "string" ||
      !locationName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Blood group and location are required",
      });
    }

    // 2. Validate blood group
    if (!VALID_BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: "Invalid blood group",
      });
    }

    // 3. Validate coordinates
    const coords = parseValidCoordinates(latitude, longitude);
    if (!coords) {
      return res.status(400).json({
        success: false,
        message: "Invalid location coordinates",
      });
    }

    // 4. Validate location name
    if (locationName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Location name must be at least 2 characters",
      });
    }

    // 5. Check existing profile
    const existingProfile = await DonorProfile.findOne({
      userId: req.user._id,
    });

    if (existingProfile) {
      return res.status(409).json({
        success: false,
        message: "Donor profile already exists",
      });
    }

    // 6. Create profile
    await DonorProfile.create({
      userId: req.user._id,
      bloodGroup,
      locationName: locationName.trim(),
      location: {
        type: "Point",
        coordinates: [coords.lng, coords.lat],
      },
    });

    return res.status(201).json({
      success: true,
      message: "Donor profile created successfully",
    });
  } catch (error) {
    console.error("Create donor profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

const getMyDonorProfile = async (req, res) => {
  try {
    const donorProfile = await DonorProfile.findOne({
      userId: req.user._id,
    });

    if (!donorProfile) {
      return res.status(404).json({
        success: false,
        message: "Donor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      donorProfile,
    });
  } catch (error) {
    console.error("Get donor profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

const updateDonorProfile = async (req, res) => {
  try {
    const { bloodGroup, latitude, longitude, locationName } = req.body || {};
    const updates = {};

    if (bloodGroup !== undefined) {
      if (!VALID_BLOOD_GROUPS.includes(bloodGroup)) {
        return res.status(400).json({
          success: false,
          message: "Invalid blood group",
        });
      }
      updates.bloodGroup = bloodGroup;
    }

    const hasLocationUpdate =
      latitude !== undefined ||
      longitude !== undefined ||
      locationName !== undefined;

    if (hasLocationUpdate) {
      if (
        latitude === undefined ||
        longitude === undefined ||
        typeof locationName !== "string" ||
        locationName.trim().length < 2
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid location name and coordinates are required",
        });
      }

      const coords = parseValidCoordinates(latitude, longitude);
      if (!coords) {
        return res.status(400).json({
          success: false,
          message: "Invalid location coordinates",
        });
      }

      updates.locationName = locationName.trim();
      updates.location = {
        type: "Point",
        coordinates: [coords.lng, coords.lat],
      };
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided to update",
      });
    }

    const donorProfile = await DonorProfile.findOneAndUpdate(
      { userId: req.user._id },
      updates,
      { new: true, runValidators: true },
    );

    if (!donorProfile) {
      return res.status(404).json({
        success: false,
        message: "Donor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Donor profile updated successfully",
      donorProfile,
    });
  } catch (error) {
    console.error("Update donor profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

const updateDonorAvailability = async (req, res) => {
  try {
    const { isAvailable } = req.body || {};

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be a boolean",
      });
    }

    const donorProfile = await DonorProfile.findOneAndUpdate(
      { userId: req.user._id },
      { isAvailable },
      { new: true },
    );

    if (!donorProfile) {
      return res.status(404).json({
        success: false,
        message: "Donor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Donor availability updated successfully",
    });
  } catch (error) {
    console.error("Update donor availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

module.exports = {
  createDonorProfile,
  getMyDonorProfile,
  updateDonorProfile,
  updateDonorAvailability,
};
