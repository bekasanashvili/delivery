import "server-only";
import { db } from "./models";
import type { ZoneType } from "./constants";

export type ZoneOption = { id: string; name_ka: string; name_en: string; type: ZoneType };

export async function getZoneOptions(includeInactive = false): Promise<ZoneOption[]> {
  const zones = await db.zones().find(includeInactive ? {} : { active: true }, { sort: { type: -1, order: 1 } });
  return zones.map((z) => ({ id: String(z._id), name_ka: z.name_ka, name_en: z.name_en, type: z.type as ZoneType }));
}

export function zoneName(z: { name_ka: string; name_en: string } | undefined | null, lang: "ka" | "en") {
  if (!z) return "";
  return lang === "ka" ? z.name_ka : z.name_en;
}
