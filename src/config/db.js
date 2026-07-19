const mongoose = require("mongoose");

const buildMongoUri = () => {
  if (process.env.MONGO_URI) {
    return process.env.MONGO_URI;
  }

  const host = process.env.MONGO_HOST || "127.0.0.1";
  const port = process.env.MONGO_PORT || "27017";
  const dbName = process.env.MONGO_DB_NAME || "splitwise";

  return `mongodb://${host}:${port}/${dbName}`;
};

const connectDB = async () => {
  const mongoUri = buildMongoUri();

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000,
    });
    // eslint-disable-next-line no-console
    console.log(`MongoDB connected to ${mongoUri}`);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
};

module.exports = connectDB;
