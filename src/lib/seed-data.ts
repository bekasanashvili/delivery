import { db } from "./models";

export const DEFAULT_ZONES: { name_ka: string; name_en: string; type: "tbilisi" | "region" }[] = [
  { name_ka: "ვაკე", name_en: "Vake", type: "tbilisi" },
  { name_ka: "საბურთალო", name_en: "Saburtalo", type: "tbilisi" },
  { name_ka: "მთაწმინდა", name_en: "Mtatsminda", type: "tbilisi" },
  { name_ka: "კრწანისი", name_en: "Krtsanisi", type: "tbilisi" },
  { name_ka: "ისანი", name_en: "Isani", type: "tbilisi" },
  { name_ka: "სამგორი", name_en: "Samgori", type: "tbilisi" },
  { name_ka: "ჩუღურეთი", name_en: "Chughureti", type: "tbilisi" },
  { name_ka: "დიდუბე", name_en: "Didube", type: "tbilisi" },
  { name_ka: "ნაძალადევი", name_en: "Nadzaladevi", type: "tbilisi" },
  { name_ka: "გლდანი", name_en: "Gldani", type: "tbilisi" },
  { name_ka: "აჭარა", name_en: "Adjara", type: "region" },
  { name_ka: "გურია", name_en: "Guria", type: "region" },
  { name_ka: "იმერეთი", name_en: "Imereti", type: "region" },
  { name_ka: "კახეთი", name_en: "Kakheti", type: "region" },
  { name_ka: "ქვემო ქართლი", name_en: "Kvemo Kartli", type: "region" },
  { name_ka: "მცხეთა-მთიანეთი", name_en: "Mtskheta-Mtianeti", type: "region" },
  { name_ka: "რაჭა-ლეჩხუმი და ქვემო სვანეთი", name_en: "Racha-Lechkhumi and Kvemo Svaneti", type: "region" },
  { name_ka: "სამეგრელო-ზემო სვანეთი", name_en: "Samegrelo-Zemo Svaneti", type: "region" },
  { name_ka: "სამცხე-ჯავახეთი", name_en: "Samtskhe-Javakheti", type: "region" },
  { name_ka: "შიდა ქართლი", name_en: "Shida Kartli", type: "region" },
];

/** Idempotent: creates default settings and zones on an empty database. */
export async function ensureSeed() {
  await db.settings().updateOne(
    { _id: "global" },
    { $setOnInsert: { tbilisiTariff: 5, regionTariff: 10, tbilisiViaHub: false, hubAddress: "" } },
    { upsert: true },
  );
  if ((await db.zones().countDocuments()) === 0) {
    await db.zones().insertMany(DEFAULT_ZONES.map((z, i) => ({ ...z, order: i, active: true })));
  }
}
