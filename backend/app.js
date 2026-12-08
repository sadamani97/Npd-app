// app.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import complaintRoutes from "./routes/complaint.routes.js";
import circularRoutes from "./routes/circular.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import roomRoutes from "./routes/room.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import electricityMeterRoutes from "./routes/electricityMeter.routes.js";
import foodMenuRoutes from "./routes/foodMenu.routes.js";
import foodConfirmationRoutes from "./routes/foodConfirmation.routes.js";
import superAdminRoutes from "./routes/superAdmin.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { securityHeaders, authRateLimiter, apiRateLimiter } from "./middlewares/security.middleware.js";

// Import centralized models and associations
import {
  User,
  Complaint,
  VacatedUser,
  Circular,
  Room,
  Payment,
  ElectricityMeter,
  FoodMenu,
  FoodConfirmation,
  Hostel,
  SuperAdmin
} from "./models/index.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const defaultAllowedOrigins = [
  "http://localhost",
  "http://127.0.0.1",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
  "http://localhost:3002",
  "http://127.0.0.1:3002",
  "http://localhost:3003",
  "http://127.0.0.1:3003",
  "http://localhost:3004",
  "http://127.0.0.1:3004",
  "http://localhost:3005",
  "http://127.0.0.1:3005",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
];

const envAllowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...envAllowedOrigins])];

const isAllowedOrigin = (origin) => {
  if (!origin) return true; // Postman, curl, server-to-server, mobile native
  if (allowedOrigins.includes(origin)) return true;
  if (process.env.CLIENT_ORIGIN === "*") return true;
  // Dynamic localhost / 127.0.0.1 matching
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  // Common cloud deployment platforms
  if (/^https:\/\/.*\.vercel\.app$/.test(origin) ||
      /^https:\/\/.*\.onrender\.com$/.test(origin) ||
      /^https:\/\/.*\.netlify\.app$/.test(origin)) {
    return true;
  }
  return false;
};

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    const corsError = new Error(`CORS blocked for origin: ${origin}`);
    corsError.status = 403;
    return callback(corsError);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
};

app.use(securityHeaders);
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use("/api", apiRateLimiter);

// Debug logging middleware
app.use((req, res, next) => {
  if (req.path.includes("electricity-meters")) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  }
  next();
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Server is running" });
});

// Routes
app.use("/api/auth", authRateLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/circulars", circularRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/electricity-meters", electricityMeterRoutes);
app.use("/api/food-menus", foodMenuRoutes);
app.use("/api/food-confirmations", foodConfirmationRoutes);
app.use("/api/super-admin", superAdminRoutes);

// Compatibility aliases for deployments that configure the backend origin
// without /api. Canonical routes remain under /api.
app.use("/auth", authRateLimiter, authRoutes);
app.use("/users", userRoutes);
app.use("/complaints", complaintRoutes);
app.use("/circulars", circularRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/rooms", roomRoutes);
app.use("/payments", paymentRoutes);
app.use("/electricity-meters", electricityMeterRoutes);
app.use("/food-menus", foodMenuRoutes);
app.use("/food-confirmations", foodConfirmationRoutes);
app.use("/super-admin", superAdminRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Error handling
app.use(errorHandler);


export default app;