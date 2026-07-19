require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const connectDB = require("./config/db");
const auth = require("./middleware/auth");

const authRoutes = require("./routes/auth.routes");
const transactionsRoutes = require("./routes/transactions.routes");
const budgetsRoutes = require("./routes/budgets.routes");
const financeDashboardRoutes = require("./routes/finance-dashboard.routes");
const reportsRoutes = require("./routes/reports.routes");
const analyticsRoutes = require("./routes/analytics.routes");

const app = express();

// CORS — allow specific origins in production, all in dev
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",").map((o) => o.trim())
  : [];

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (curl, mobile apps, same-origin)
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0) return callback(null, true); // dev: allow all
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  })
);

app.use(express.json());
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Health check
app.get("/health", (_req, res) => res.json({ ok: true, app: "SplitWise API" }));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/transactions", auth, transactionsRoutes);
app.use("/api/budgets", auth, budgetsRoutes);
app.use("/api/finance/dashboard", auth, financeDashboardRoutes);
app.use("/api/reports", auth, reportsRoutes);
app.use("/api/analytics", auth, analyticsRoutes);

// Serve built client in production (when deployed on Render as a single service)
// On Render+Vercel split deployment, this block is unused but harmless
const clientDistPath = path.join(__dirname, "../../client/dist");
app.use(express.static(clientDistPath));
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api") || req.path === "/health") {
    return next();
  }
  return res.sendFile(path.join(clientDistPath, "index.html"), (error) => {
    if (error) next();
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Startup error:", error.message);
    process.exit(1);
  });
