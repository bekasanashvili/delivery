import { ensureSeed } from "./seed-data";

declare global {
  var _seeded: Promise<void> | undefined;
}

/** Prepares storage once per server instance: default settings and zones on an empty store. */
export async function dbConnect() {
  global._seeded ??= ensureSeed().catch((e) => {
    global._seeded = undefined;
    throw e;
  });
  await global._seeded;
}
