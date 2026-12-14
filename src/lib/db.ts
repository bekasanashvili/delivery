import mongoose from "mongoose";
import { ensureSeed } from "./seed-data";

declare global {
  var _mongoose: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } | undefined;
}

const cached = (global._mongoose ??= { conn: null, promise: null });

/** Connect once per server instance (reused across hot reloads and serverless invocations). */
export async function dbConnect() {
  if (cached.conn) return cached.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.");
  cached.promise ??= mongoose.connect(uri, { bufferCommands: false }).then(async (m) => {
    await ensureSeed();
    return m;
  });
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }
  return cached.conn;
}
