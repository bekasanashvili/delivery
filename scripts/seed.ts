/**
 * Creates default zones + settings and an admin account in the current store:
 * data.json, or MongoDB when MONGODB_URI is set.
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed
 */
import { config } from "dotenv";
import bcrypt from "bcryptjs";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const { ensureSeed } = await import("../src/lib/seed-data");
  const { db } = await import("../src/lib/models");
  const { storageMode } = await import("../src/lib/store");
  await ensureSeed();
  console.log(`Zones and settings ready (${storageMode()}).`);
  if (email && password) {
    const passwordHash = await bcrypt.hash(password, 10);
    await db.users().updateOne(
      { email },
      { $set: { passwordHash, role: "admin", active: true }, $setOnInsert: { firstName: "Admin", lastName: "", phone: "-", createdAt: new Date() } },
      { upsert: true },
    );
    console.log(`Admin ready: ${email}`);
  } else {
    console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD to create an admin.");
  }
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
