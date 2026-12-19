require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const savedAddressRoutes = require("./routes/savedAddressRoutes");
const connectDB = require("./config/db");
const healthRoutes = require("./routes/health");
const authRoutes = require("./routes/authRoutes");
const technicianRoutes = require("./routes/technicianRoutes");
const serviceRequestRoutes = require("./routes/serviceRequestRoutes");
const technicianSearchRoutes = require("./routes/technicianSearchRoutes");
const technicianDetailsRoutes = require("./routes/technicianDetailsRoutes");

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// API Routes
app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/technician", technicianRoutes);
app.use("/api/technicians", technicianSearchRoutes);
app.use("/api/technicians", technicianDetailsRoutes);
app.use("/api/requests", serviceRequestRoutes);
app.use("/api/saved-addresses", savedAddressRoutes);
// Global error handler (e.g. malformed JSON body)
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload.",
    });
  }

  console.error("[SERVER ERROR]", err);
  return res.status(err?.status || 500).json({
    success: false,
    message: err?.message || "Internal server error.",
  });
});

// Server Configuration
const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    // Fail fast with a clear message if .env is incomplete
    const missing = ["MONGO_URI", "JWT_SECRET"].filter((key) => !process.env[key]);
    if (missing.length) {
      throw new Error(`Missing ${missing.join(", ")} in backend/.env (see backend/.env.example)`);
    }

    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
