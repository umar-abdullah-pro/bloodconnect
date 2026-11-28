const DonorProfile = require("../models/DonorProfile");
const Donation = require("../models/Donation");
const ContactRequest = require("../models/ContactRequest");
const { getCompatibleDonorGroups } = require("../utils/bloodCompatibility");
const {
  calculateDonorPriority,
  isDonorEligibleByDonationDate,
} = require("../utils/donorPriority");

// Round displayed distances to 0.5 km buckets to prevent exact-coordinate trilateration
const coarsenDistanceKm = (exactDistanceInKm) => {
  return Number(Math.max(0.5, Math.ceil(exactDistanceInKm * 2) / 2).toFixed(1));
};

const findMatchingDonors = async (
  bloodGroup,
  latitude,
  longitude,
  requesterId,
  maxDistance = 10000,
  bloodRequestId = null,
) => {
  const compatibleGroups = getCompatibleDonorGroups(bloodGroup);
  if (compatibleGroups.length === 0) {
    return [];
  }

  const donors = await DonorProfile.aggregate([
    {
      $geoNear: {
        near: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
        distanceField: "distanceInMeters",
        maxDistance,
        spherical: true,
        query: {
          isAvailable: true,
          userId: { $ne: requesterId },
          bloodGroup: { $in: compatibleGroups },
        },
      },
    },
    { $limit: 100 },
  ]);

  if (donors.length === 0) {
    return [];
  }

  const donorUserIds = donors.map((donor) => donor.userId);

  const [latestDonations, existingRequests] = await Promise.all([
    Donation.aggregate([
      { $match: { donorId: { $in: donorUserIds } } },
      { $sort: { donationDate: -1 } },
      {
        $group: {
          _id: "$donorId",
          latestDonationDate: { $first: "$donationDate" },
        },
      },
    ]),
    bloodRequestId
      ? ContactRequest.find({
          bloodRequestId,
          requesterId,
          status: { $in: ["PENDING", "ACCEPTED", "REJECTED"] },
        }).select("donorId status")
      : Promise.resolve([]),
  ]);

  const donationByUserId = new Map(
    latestDonations.map((entry) => [
      entry._id.toString(),
      entry.latestDonationDate,
    ]),
  );

  const contactStatusByDonorUserId = new Map(
    existingRequests.map((reqDoc) => [
      reqDoc.donorId.toString(),
      reqDoc.status,
    ]),
  );

  const eligibleDonors = [];

  for (const donor of donors) {
    const userIdKey = donor.userId.toString();
    const latestDonationDate = donationByUserId.get(userIdKey) || null;

    if (!isDonorEligibleByDonationDate(latestDonationDate)) {
      continue;
    }

    const exactDistanceInKm = donor.distanceInMeters / 1000;
    const priorityScore = calculateDonorPriority({
      distanceInKm: exactDistanceInKm,
      latestDonationDate,
    });

    eligibleDonors.push({
      donorId: donor._id,
      bloodGroup: donor.bloodGroup,
      distanceInKm: coarsenDistanceKm(exactDistanceInKm),
      exactDistanceInKm,
      latestDonationDate,
      contactStatus: contactStatusByDonorUserId.get(userIdKey) || null,
      priorityScore,
    });
  }

  eligibleDonors.sort(
    (a, b) =>
      b.priorityScore - a.priorityScore ||
      a.exactDistanceInKm - b.exactDistanceInKm,
  );

  return eligibleDonors
    .slice(0, 50)
    .map(
      ({
        donorId,
        bloodGroup: donorBloodGroup,
        distanceInKm,
        latestDonationDate,
        contactStatus,
      }) => ({
        donorId,
        bloodGroup: donorBloodGroup,
        distanceInKm,
        latestDonationDate,
        contactStatus,
      }),
    );
};

module.exports = { findMatchingDonors, coarsenDistanceKm };
