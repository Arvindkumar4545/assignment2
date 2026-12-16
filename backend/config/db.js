import mongoose from "mongoose";

function formatDatabaseError(error) {
  const message = error?.message || "Unknown database connection error.";
  if (error?.code === 8000 || /bad auth|authentication failed/i.test(message)) {
    return new Error(
      "MongoDB authentication failed (bad auth). Verify your Atlas Database Access username/password in MONGODB_URI, ensure special characters in the password (such as @, #, :, /, ?) are URL-encoded, and do not leave <db_password> brackets in the URI.",
    );
  }
  if (error?.name === "MongooseServerSelectionError" || /ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(message)) {
    return new Error(
      "Could not reach MongoDB. Check that your MongoDB server is running locally or that MongoDB Atlas Network Access allows Render (0.0.0.0/0).",
    );
  }
  return new Error(`Database connection failed: ${message}`);
}

export async function connectDatabase() {
  const rawUri = process.env.MONGODB_URI;
  const uri = typeof rawUri === "string" ? rawUri.trim().replace(/^["']|["']$/g, "") : "";

  if (!uri) {
    throw new Error("MONGODB_URI environment variable is missing or empty.");
  }
  if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
    throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://.");
  }
  if (/<db_password>|<password>|<username>/i.test(uri)) {
    throw new Error("MONGODB_URI still contains placeholder brackets (<username> or <db_password>). Replace them with your real database credentials.");
  }

  try {
    const connection = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connected: ${connection.connection.host} (db: ${connection.connection.name})`);
    return connection;
  } catch (error) {
    throw formatDatabaseError(error);
  }
}
