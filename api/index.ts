import "dotenv/config";
import app from "../src/app";
import { connectDB } from "../src/config/db/db_connection";

export default async function handler(req: any, res: any) {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Database connection failed" });
  }
}