/**
 * Creates default zones + settings and an admin account.
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed
 * Reads MONGODB_URI from .env.local (or the environment).
 */
import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true });
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

async function main() {
  const uri = process.env.MONGODB_URI;
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!uri) throw new Error("MONGODB_URI is not set");
  await mongoose.connect(uri);
  // Import after connecting so models register on this connection.
  const { ensureSeed } = await import("../src/lib/seed-data");
  const { User } = await import("../src/lib/models");
  await ensureSeed();
  console.log("Zones and settings ready.");
  if (email && password) {
    const passwordHash = await bcrypt.hash(password, 10);
    await User.updateOne(
      { email },
      { $set: { passwordHash, role: "admin" }, $setOnInsert: { email, firstName: "Admin", lastName: "", phone: "-" } },
      { upsert: true },
    );
    console.log(`Admin ready: ${email}`);
  } else {
    console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD to create an admin.");
  }
  await mongoose.disconnect();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
