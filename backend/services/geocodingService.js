const GEOCODE_TIMEOUT_MS = 8000;

const getApiKey = () => {
  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) {
    throw new Error("GEOAPIFY_API_KEY is not configured");
  }
  return apiKey;
};

const geocodeLocation = async (location) => {
  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  const countryCode = process.env.GEOAPIFY_COUNTRY_CODE || "in";

  url.searchParams.set("text", location);
  if (countryCode && countryCode !== "all") {
    url.searchParams.set("filter", `countrycode:${countryCode}`);
  }
  url.searchParams.set("limit", "5");
  url.searchParams.set("format", "json");
  url.searchParams.set("apiKey", getApiKey());

  const response = await fetch(url, {
    signal: AbortSignal.timeout(GEOCODE_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error("Geocoding service failed");
  }

  const data = await response.json();

  return Array.isArray(data.results) ? data.results : [];
};

const reverseGeocodeLocation = async (latitude, longitude) => {
  const url = new URL("https://api.geoapify.com/v1/geocode/reverse");

  url.searchParams.set("lat", latitude);
  url.searchParams.set("lon", longitude);
  url.searchParams.set("format", "json");
  url.searchParams.set("apiKey", getApiKey());

  const response = await fetch(url, {
    signal: AbortSignal.timeout(GEOCODE_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error("Reverse geocoding service failed");
  }

  const data = await response.json();

  return data.results?.[0] || null;
};

module.exports = { geocodeLocation, reverseGeocodeLocation };
