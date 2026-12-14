/**
 * Regenerates data.json with demo data (zones, accounts, ~60 parcels, balances).
 *   npm run mock
 * Overwrites data.json. Ignores MONGODB_URI: this always writes the JSON file.
 */
import fs from "node:fs";
import path from "node:path";

async function main() {
  delete process.env.MONGODB_URI;
  const file = path.join(process.cwd(), "data.json");
  fs.writeFileSync(file, "{}\n");
  const { ensureSeed } = await import("../src/lib/seed-data");
  const { seedMockData, DEMO_PASSWORD } = await import("./mock-data");
  await ensureSeed();
  const { accounts, parcels } = await seedMockData();
  console.log(`Wrote ${file}: ${parcels} parcels.`);
  console.log(`Demo accounts (password "${DEMO_PASSWORD}"):\n  ${accounts.join("\n  ")}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
