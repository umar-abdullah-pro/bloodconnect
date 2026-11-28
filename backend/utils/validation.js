const VALID_BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const parseFiniteNumber = (value) => {
  if (
    value === undefined ||
    value === null ||
    typeof value === "boolean" ||
    Array.isArray(value) ||
    typeof value === "object"
  ) {
    return null;
  }

  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseValidCoordinates = (latitude, longitude) => {
  const lat = parseFiniteNumber(latitude);
  const lng = parseFiniteNumber(longitude);

  if (
    lat === null ||
    lng === null ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return { lat, lng };
};

const parsePositiveInteger = (value) => {
  const parsed = parseFiniteNumber(value);
  if (parsed === null || !Number.isInteger(parsed) || parsed < 1) {
    return null;
  }
  return parsed;
};

module.exports = {
  VALID_BLOOD_GROUPS,
  parseValidCoordinates,
  parsePositiveInteger,
};
