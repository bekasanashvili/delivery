/**
 * Local dev without a MongoDB URL: starts an in-memory MongoDB on port 27018,
 * seeds zones, settings and mock data (accounts, parcels, balances), and keeps
 * running until Ctrl+C. Data is lost when it stops.
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

const PORT = 27018;

async function main() {
  const server = await MongoMemoryServer.create({ instance: { port: PORT, dbName: "delivery" } });
  const uri = server.getUri("delivery");
  await mongoose.connect(uri);
  const { ensureSeed } = await import("../src/lib/seed-data");
  const { seedMockData, DEMO_PASSWORD } = await import("./mock-data");
  await ensureSeed();
  const { accounts, parcels } = await seedMockData();

  console.log(`\nIn-memory MongoDB ready: ${uri}`);
  console.log(`${parcels} mock parcels. Demo accounts (password "${DEMO_PASSWORD}"):\n  ${accounts.join("\n  ")}\n`);
  const stop = async () => { await mongoose.disconnect(); await server.stop(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
main().catch((e) => { console.error(e); process.exit(1); });
