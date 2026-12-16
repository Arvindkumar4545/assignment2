import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { connectDatabase } from "./config/db.js";
import { seedSampleProducts } from "./seed.js";
import authRoutes from "./routes/authRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import { handleError, notFound } from "./middleware/errorMiddleware.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDir = path.resolve(__dirname, "../frontend/dist");
const hasFrontendBuild = fs.existsSync(path.join(frontendDistDir, "index.html"));

const requiredEnvironment = ["MONGODB_URI", "JWT_SECRET"];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]);
if (missingEnvironment.length) {
  console.error(`Missing required environment variable(s): ${missingEnvironment.join(", ")}`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters long.");
  process.exit(1);
}

const app = express();
const allowedOrigins = [
  ...(process.env.CLIENT_URL || "http://localhost:5173").split(","),
  process.env.RENDER_EXTERNAL_URL || "",
]
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (request, response) => {
  const isConnected = mongoose.connection.readyState === 1;
  response.status(isConnected ? 200 : 503).json({
    status: isConnected ? "ok" : "error",
    database: isConnected ? "connected" : "disconnected",
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

if (hasFrontendBuild) {
  app.use(express.static(frontendDistDir));
  app.use((request, response, next) => {
    if (request.method !== "GET" || request.path.startsWith("/api")) return next();
    return response.sendFile(path.join(frontendDistDir, "index.html"));
  });
}

app.use(notFound);
app.use(handleError);

const port = Number(process.env.PORT) || 5000;
try {
  await connectDatabase();

  if (process.env.SEED_DATABASE !== "false") {
    try {
      await seedSampleProducts();
    } catch (seedError) {
      console.warn("Optional startup seeding failed (continuing startup):", seedError.message);
    }
  }

  app.listen(port, () => console.log(`API server listening at http://localhost:${port}`));
} catch (error) {
  console.error("Could not start the API server:", error.message);
  process.exit(1);
}
