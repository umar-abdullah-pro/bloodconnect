process.env.NODE_ENV = "test";

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const { app, validateEnv } = require("../index");
const {
  isBloodCompatible,
  getCompatibleDonorGroups,
} = require("../utils/bloodCompatibility");
const {
  MIN_DONATION_INTERVAL_DAYS,
  isDonorEligibleByDonationDate,
  calculateDonorPriority,
} = require("../utils/donorPriority");
const { coarsenDistanceKm } = require("../services/matchingService");
const {
  parseValidCoordinates,
  parsePositiveInteger,
} = require("../utils/validation");
const {
  csrfProtection,
  createRateLimiter,
  securityHeaders,
} = require("../middlewares/securityMiddleware");

const createMockRes = () => {
  const headers = {};
  return {
    statusCode: 200,
    body: null,
    headers,
    setHeader(name, value) {
      headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
};

test("blood compatibility and compatible donor groups", () => {
  assert.equal(isBloodCompatible("O-", "AB+"), true);
  assert.equal(isBloodCompatible("A+", "O-"), false);
  assert.deepEqual(getCompatibleDonorGroups("O-"), ["O-"]);
  assert.equal(getCompatibleDonorGroups("AB+").length, 8);
});

test("validation helpers reject falsy coercion bypasses", () => {
  assert.equal(parseValidCoordinates("", ""), null);
  assert.equal(parseValidCoordinates(null, null), null);
  assert.equal(parseValidCoordinates(false, true), null);
  assert.equal(parseValidCoordinates(91, 77), null);
  assert.equal(parseValidCoordinates(28.6, 181), null);
  assert.deepEqual(parseValidCoordinates("28.4595", "77.0266"), {
    lat: 28.4595,
    lng: 77.0266,
  });

  assert.equal(parsePositiveInteger(true), null);
  assert.equal(parsePositiveInteger(""), null);
  assert.equal(parsePositiveInteger(0), null);
  assert.equal(parsePositiveInteger(1.5), null);
  assert.equal(parsePositiveInteger("2"), 2);
});

test("donor priority and donation cooldown eligibility", () => {
  const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  const eligibleDaysAgo = new Date(
    Date.now() - (MIN_DONATION_INTERVAL_DAYS + 5) * 24 * 60 * 60 * 1000,
  );
  const longAgo = new Date(Date.now() - 130 * 24 * 60 * 60 * 1000);

  assert.equal(isDonorEligibleByDonationDate(null), true);
  assert.equal(isDonorEligibleByDonationDate(tenDaysAgo), false);
  assert.equal(isDonorEligibleByDonationDate(eligibleDaysAgo), true);

  assert.equal(
    calculateDonorPriority({ distanceInKm: 1.2, latestDonationDate: longAgo }),
    80,
  );
  assert.equal(
    calculateDonorPriority({ distanceInKm: 4.5, latestDonationDate: null }),
    60,
  );
});

test("coarsenDistanceKm rounds up to 0.5 km buckets", () => {
  assert.equal(coarsenDistanceKm(0.08), 0.5);
  assert.equal(coarsenDistanceKm(1.23), 1.5);
  assert.equal(coarsenDistanceKm(2.0), 2);
  assert.equal(coarsenDistanceKm(4.6), 5);
});

test("securityHeaders sets defensive headers", () => {
  const res = createMockRes();
  let nextCalled = false;
  securityHeaders({}, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.headers["X-Content-Type-Options"], "nosniff");
  assert.equal(res.headers["X-Frame-Options"], "DENY");
  assert.equal(res.headers["Referrer-Policy"], "no-referrer");
});

test("csrfProtection blocks disallowed origins and missing custom header on browser mutations", () => {
  const prevClientUrl = process.env.CLIENT_URL;
  process.env.CLIENT_URL = "http://localhost:5173";

  try {
    // Disallowed origin
    const reqBadOrigin = {
      method: "POST",
      get: (h) => (h.toLowerCase() === "origin" ? "https://evil.example" : undefined),
    };
    const res1 = createMockRes();
    csrfProtection(reqBadOrigin, res1, () => assert.fail("Should not call next"));
    assert.equal(res1.statusCode, 403);

    // Allowed origin without X-Requested-With
    const reqNoHeader = {
      method: "POST",
      get: (h) => (h.toLowerCase() === "origin" ? "http://localhost:5173" : undefined),
    };
    const res2 = createMockRes();
    csrfProtection(reqNoHeader, res2, () => assert.fail("Should not call next"));
    assert.equal(res2.statusCode, 403);

    // Allowed origin with X-Requested-With
    const reqValid = {
      method: "POST",
      get: (h) => {
        const key = h.toLowerCase();
        if (key === "origin") return "http://localhost:5173";
        if (key === "x-requested-with") return "XMLHttpRequest";
        return undefined;
      },
    };
    const res3 = createMockRes();
    let passed = false;
    csrfProtection(reqValid, res3, () => {
      passed = true;
    });
    assert.equal(passed, true);
  } finally {
    if (prevClientUrl === undefined) {
      delete process.env.CLIENT_URL;
    } else {
      process.env.CLIENT_URL = prevClientUrl;
    }
  }
});

test("createRateLimiter enforces max requests", () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
  const req = { ip: "127.0.0.1" };

  let nextCount = 0;
  limiter(req, createMockRes(), () => {
    nextCount += 1;
  });
  limiter(req, createMockRes(), () => {
    nextCount += 1;
  });

  const res3 = createMockRes();
  limiter(req, res3, () => {
    nextCount += 1;
  });

  assert.equal(nextCount, 2);
  assert.equal(res3.statusCode, 429);
  assert.equal(res3.body.success, false);
});

test("validateEnv throws when required variables are missing", () => {
  const snapshot = {
    PORT: process.env.PORT,
    MONGO_URI: process.env.MONGO_URI,
    SESSION_SECRET: process.env.SESSION_SECRET,
    GEOAPIFY_API_KEY: process.env.GEOAPIFY_API_KEY,
  };

  delete process.env.SESSION_SECRET;
  try {
    assert.throws(() => validateEnv(), /SESSION_SECRET/);
  } finally {
    Object.entries(snapshot).forEach(([k, v]) => {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    });
  }
});

test("Express app serves health, JSON 404, and JSON malformed-body 400", async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get("x-powered-by"), null);
    assert.equal(healthRes.headers.get("x-content-type-options"), "nosniff");
    const healthJson = await healthRes.json();
    assert.equal(healthJson.success, true);

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(notFoundRes.status, 404);
    const notFoundJson = await notFoundRes.json();
    assert.equal(notFoundJson.success, false);

    const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonBody = await badJsonRes.json();
    assert.equal(badJsonBody.message, "Invalid JSON payload");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
