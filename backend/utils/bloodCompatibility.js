const compatibilityMap = {
  // Red-cell transfusion compatibility used for whole-blood/red-cell donor matching.
  "A+": ["A+", "AB+"],
  "A-": ["A+", "A-", "AB+", "AB-"],

  "B+": ["B+", "AB+"],
  "B-": ["B+", "B-", "AB+", "AB-"],

  "AB+": ["AB+"],
  "AB-": ["AB+", "AB-"],

  "O+": ["O+", "A+", "B+", "AB+"],
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

const isBloodCompatible = (donorGroup, recipientGroup) => {
  return compatibilityMap[donorGroup]?.includes(recipientGroup) || false;
};

const getCompatibleDonorGroups = (recipientGroup) => {
  return Object.keys(compatibilityMap).filter((donorGroup) =>
    compatibilityMap[donorGroup].includes(recipientGroup),
  );
};

module.exports = { isBloodCompatible, getCompatibleDonorGroups };
