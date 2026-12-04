import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import AppError from "./utils/AppError.js";
import User from "./models/User.js";
import MessageScan from "./models/MessageScan.js";
import ScamReport from "./models/ScamReport.js";
import { createAuthRoutes } from "./routes/authRoutes.js";
import { createDetectionRoutes } from "./routes/detectionRoutes.js";
import { createReportRoutes } from "./routes/reportRoutes.js";
import { createUserRoutes } from "./routes/userRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

function configuredOrigins(value = process.env.FRONTEND_URL || "http://localhost:5173") {
  return value.split(",").map((origin) => origin.trim()).filter(Boolean);
}

export function createApp({
  UserModel = User,
  MessageScanModel = MessageScan,
  ScamReportModel = ScamReport,
  jwtSecret = process.env.JWT_SECRET,
  jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1d",
  corsOrigins = configuredOrigins(),
  authCookieName = process.env.AUTH_COOKIE_NAME || "digital_shield_session",
  authCookieSameSite = (process.env.AUTH_COOKIE_SAME_SITE || "lax").toLowerCase(),
  authCookieSecure = process.env.AUTH_COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
  apiRateLimitMax = Number(process.env.API_RATE_LIMIT_MAX) || 300,
  authRateLimitMax = Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  rateLimitWindowMs = Number(process.env.API_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  trustProxyHops = Number(process.env.TRUST_PROXY) || 0,
} = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", trustProxyHops);
  app.use(helmet());
  app.use(cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin || corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, "This origin is not allowed by the CORS policy."));
    },
  }));
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());
  app.use("/api", rateLimit({
    windowMs: rateLimitWindowMs,
    limit: apiRateLimitMax,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler(_request, response) {
      response.status(429).json({ message: "Too many API requests. Please wait and try again." });
    },
  }));
  app.use("/api/auth", rateLimit({
    windowMs: rateLimitWindowMs,
    limit: authRateLimitMax,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler(_request, response) {
      response.status(429).json({ message: "Too many sign-in attempts. Please wait before trying again." });
    },
  }));
  app.use("/api", (_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  app.get("/api/health", (_request, response) => {
    response.json({
      status: "ok",
      database: mongoose.connection.readyState === 1 ? "connected" : "not_connected",
    });
  });
  const authOptions = {
    UserModel,
    jwtSecret,
    jwtExpiresIn,
    cookieName: authCookieName,
    cookieOptions: { httpOnly: true, secure: authCookieSecure, sameSite: authCookieSameSite, path: "/" },
  };
  app.use("/api/auth", createAuthRoutes(authOptions));
  app.use("/api/users", createUserRoutes({ UserModel, jwtSecret, cookieName: authCookieName }));
  app.use("/api/detection", createDetectionRoutes({ MessageScanModel, jwtSecret, cookieName: authCookieName }));
  app.use("/api/reports", createReportRoutes({ ScamReportModel, jwtSecret, cookieName: authCookieName }));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
