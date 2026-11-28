const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const extractOrigin = (value) => {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

const getAllowedOrigins = () => {
  return (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => extractOrigin(origin.trim()) || origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

const securityHeaders = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "geolocation=(self)");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");

  if (process.env.NODE_ENV === "production") {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }

  next();
};

const csrfProtection = (req, res, next) => {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  const allowedOrigins = getAllowedOrigins();
  const origin = req.get("origin");
  const referer = req.get("referer");
  const secFetchSite = req.get("sec-fetch-site");
  const secFetchMode = req.get("sec-fetch-mode");

  // Block simple form navigations or no-cors requests against JSON API routes
  if (secFetchMode === "navigate" || secFetchMode === "no-cors") {
    return res.status(403).json({
      success: false,
      message: "Cross-site request blocked",
    });
  }

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed",
    });
  }

  if (!origin && referer) {
    const refererOrigin = extractOrigin(referer);
    if (!refererOrigin || !allowedOrigins.includes(refererOrigin)) {
      return res.status(403).json({
        success: false,
        message: "Referer not allowed",
      });
    }
  }

  // Require custom header on browser-originated mutating requests to defeat form/simple-request CSRF
  const isBrowserRequest = Boolean(origin || referer || secFetchSite || secFetchMode);
  if (isBrowserRequest && req.get("x-requested-with") !== "XMLHttpRequest") {
    return res.status(403).json({
      success: false,
      message: "Missing required CSRF header",
    });
  }

  return next();
};

const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests, please try again later",
  keyGenerator = (req) => req.user?._id?.toString() || req.ip,
} = {}) => {
  const hits = new Map();

  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, windowMs);

  // Avoid keeping Node event loop alive during scripts/tests
  if (typeof cleanupInterval.unref === "function") {
    cleanupInterval.unref();
  }

  return (req, res, next) => {
    const now = Date.now();
    const key = keyGenerator(req) || "unknown";
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
    }

    entry.count += 1;
    hits.set(key, entry);

    const remaining = Math.max(0, max - entry.count);
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil((entry.resetAt - now) / 1000)));

    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        success: false,
        message,
      });
    }

    return next();
  };
};

module.exports = {
  getAllowedOrigins,
  securityHeaders,
  csrfProtection,
  createRateLimiter,
};
