const MIN_DONATION_INTERVAL_DAYS = 56;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const getDaysSinceDonation = (latestDonationDate) => {
  if (!latestDonationDate) return null;
  return (Date.now() - new Date(latestDonationDate).getTime()) / MS_PER_DAY;
};

const isDonorEligibleByDonationDate = (
  latestDonationDate,
  minIntervalDays = MIN_DONATION_INTERVAL_DAYS,
) => {
  const daysSinceDonation = getDaysSinceDonation(latestDonationDate);
  if (daysSinceDonation === null) return true;
  return daysSinceDonation >= minIntervalDays;
};

const calculateDonorPriority = ({ distanceInKm, latestDonationDate }) => {
  let score = 0;

  // Closer donors get higher priority
  if (distanceInKm <= 2) {
    score += 50;
  } else if (distanceInKm <= 5) {
    score += 40;
  } else if (distanceInKm <= 10) {
    score += 30;
  }

  // Donation history priority
  const daysSinceDonation = getDaysSinceDonation(latestDonationDate);
  if (daysSinceDonation === null) {
    score += 20;
  } else if (daysSinceDonation >= 120) {
    score += 30;
  } else if (daysSinceDonation >= 90) {
    score += 20;
  } else if (daysSinceDonation >= 60) {
    score += 10;
  }

  return score;
};

module.exports = {
  MIN_DONATION_INTERVAL_DAYS,
  isDonorEligibleByDonationDate,
  calculateDonorPriority,
};
