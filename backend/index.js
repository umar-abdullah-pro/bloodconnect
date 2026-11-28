const express = require("express");
const cors = require("cors");
if (process.env.NODE_ENV !== "test") {
  require("dotenv").config();
}
const session = require("express-session");
const MongoStore = require("connect-mongo").default;

const connectDB = require("./config/database");
const { getSessionCookieOptions } = require("./config/sessionConfig");
const {
  getAllowedOrigins,
  securityHeaders,
  csrfProtection,
  createRateLimiter,
} = require("./middlewares/securityMiddleware");
const authRouter = require("./routes/authRouter");
const donorRouter = require("./routes/donorRouter");
const donationRouter = require("./routes/donationRouter");
const bloodRequestRouter = require("./routes/bloodRequestRouter");
const contactRequestRouter = require("./routes/contactRequestRouter");
const locationRouter = require("./routes/locationRouter");

const app = express();

app.disable("x-powered-by");
app.use(securityHeaders);

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = getAllowedOrigins();
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const corsError = new Error("Not allowed by CORS");
      corsError.status = 403;
      return callback(corsError);
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "X-Requested-With"],
  }),
);

app.use(express.json({ limit: "10kb" }));

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(csrfProtection);

const isTestEnv = process.env.NODE_ENV === "test";
const sessionSecret =
  process.env.SESSION_SECRET || (isTestEnv ? "test-session-secret" : undefined);

if (sessionSecret && (isTestEnv || process.env.MONGO_URI)) {
  app.use(
    session({
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      ...(isTestEnv
        ? {}
        : {
            store: MongoStore.create({
              mongoUrl: process.env.MONGO_URI,
              ttl: 60 * 60 * 24 * 7,
            }),
          }),
      cookie: {
        ...getSessionCookieOptions(),
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    }),
  );
}

const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: "Too many API requests, please try again later",
});

app.use("/api", apiRateLimiter);

app.use("/api/auth", authRouter);
app.use("/api/donor", donorRouter);
app.use("/api/donation", donationRouter);
app.use("/api/blood-request", bloodRequestRouter);
app.use("/api/contact-request", contactRequestRouter);
app.use("/api/location", locationRouter);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "BloodConnect API is running",
  });
});

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }

  if (err?.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request payload too large",
    });
  }

  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Not allowed by CORS",
    });
  }

  console.error("Unhandled server error:", err);
  return res.status(err?.status || 500).json({
    success: false,
    message: "Internal Server Error",
  });
});

const validateEnv = () => {
  const required = ["PORT", "MONGO_URI", "SESSION_SECRET", "GEOAPIFY_API_KEY"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
  }
};

const startServer = async () => {
  validateEnv();
  const PORT = process.env.PORT;
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  });
}

module.exports = { app, validateEnv };
