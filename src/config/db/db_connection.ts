import mongoose from "mongoose";

let cached: Promise<typeof mongoose> | null = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!cached) {
    cached = mongoose.connect(process.env.MONGO_URI as string, {
      serverSelectionTimeoutMS: 10000,
    });
  }
  try {
    await cached;
  } catch (err) {
    cached = null;
    throw err;
  }
  return mongoose;
};