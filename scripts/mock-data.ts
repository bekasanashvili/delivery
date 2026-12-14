/**
 * Demo data for local development (used by scripts/dev-db.ts).
 * Deterministic: the same parcels are generated every run.
 */
import bcrypt from "bcryptjs";
import { accountKeyForParcel, db, type CompanyDoc, type UserDoc } from "../src/lib/models";
import { newId } from "../src/lib/store";
import { calculatePrice } from "../src/lib/pricing";
import type { FeePayer, PaymentType, Status } from "../src/lib/constants";

export const DEMO_PASSWORD = "demo12345";

// Small seeded PRNG so the demo is stable between restarts.
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

const FIRST = ["Nino", "Giorgi", "Mariam", "Luka", "Ana", "Davit", "Tamar", "Irakli", "Salome", "Levan", "Elene", "Nika", "Keti", "Saba", "Ketevan", "Zura"];
const LAST = ["Beridze", "Kapanadze", "Gelashvili", "Maisuradze", "Lomidze", "Tsiklauri", "Khutsishvili", "Abashidze", "Chkheidze", "Jgharkava", "Kvaratskhelia", "Dolidze"];
const STREETS = ["Chavchavadze Ave", "Pekini St", "Kazbegi Ave", "Rustaveli Ave", "Vazha-Pshavela Ave", "Tsereteli Ave", "Gorgiladze St", "Agmashenebeli Ave", "Kostava St", "Paliashvili St", "Abashidze St", "Tamar Mepe Ave"];
const ITEMS = ["Shoes", "Dress", "Phone case", "Cosmetics set", "Books", "Headphones", "Kids toys", "Watch", "Bag", "Perfume", "", ""];
const FAIL_REASONS = ["Recipient did not answer the phone", "Wrong address", "Recipient refused the parcel", "Nobody at home"];
const phone = () => `5${int(50, 99)}${int(100000, 999999)}`;

/** Status path a parcel walks through to reach `final`. */
function pathTo(final: Status, viaHub: boolean): Status[] {
  const base: Status[] = ["CREATED", "PICKUP_ASSIGNED", "PICKED_UP", ...(viaHub ? (["AT_HUB"] as Status[]) : []), "OUT_FOR_DELIVERY"];
  switch (final) {
    case "CREATED": return ["CREATED"];
    case "PICKUP_ASSIGNED": return base.slice(0, 2);
    case "PICKED_UP": return base.slice(0, 3);
    case "AT_HUB": return base.slice(0, 4);
    case "OUT_FOR_DELIVERY": return base;
    case "DELIVERED": return [...base, "DELIVERED"];
    case "FAILED": return [...base, "FAILED"];
    case "RETURNED": return [...base, "FAILED", "RETURNED"];
    case "CANCELLED": return ["CREATED", "PICKUP_ASSIGNED", "CANCELLED"];
  }
}

export async function seedMockData() {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const tbilisi = await db.zones().find({ type: "tbilisi" }, { sort: { order: 1 } });
  const regions = await db.zones().find({ type: "region" }, { sort: { order: 1 } });
  const byId = new Map([...tbilisi, ...regions].map((z) => [String(z._id), z]));
  const base = { passwordHash: hash };
  type NewUser = Omit<UserDoc, "_id" | "active" | "createdAt" | "passwordHash"> & { passwordHash: string; active?: boolean };
  const mkUser = (u: NewUser) => db.users().insertOne({ active: true, createdAt: new Date(), ...u });
  type NewCompany = Omit<CompanyDoc, "_id" | "createdAt" | "pickupAddresses"> & { pickupAddresses: Omit<CompanyDoc["pickupAddresses"][number], "_id">[] };
  const mkCompany = (c: NewCompany) =>
    db.companies().insertOne({ ...c, createdAt: new Date(), pickupAddresses: c.pickupAddresses.map((a) => ({ _id: newId(), ...a })) });

  /* ---- people ---- */
  const admin = await mkUser({ ...base, firstName: "Admin", lastName: "Demo", phone: "555000000", email: "admin@demo.ge", role: "admin" });
  const half = Math.ceil(tbilisi.length / 2);
  const c1 = await mkUser({ ...base, firstName: "Giorgi", lastName: "Kurieri", phone: "555100001", email: "courier@demo.ge", role: "courier", zoneIds: tbilisi.slice(0, half).map((z) => z._id) });
  const c2 = await mkUser({ ...base, firstName: "Dato", lastName: "Mgzavri", phone: "555100002", email: "courier3@demo.ge", role: "courier", zoneIds: tbilisi.slice(half).map((z) => z._id) });
  const c3 = await mkUser({ ...base, firstName: "Nino", lastName: "Regioni", phone: "555100003", email: "courier2@demo.ge", role: "courier", zoneIds: regions.map((z) => z._id) });
  await mkUser({ ...base, firstName: "Beka", lastName: "Old", phone: "555100004", email: "courier4@demo.ge", role: "courier", active: false, zoneIds: [] });
  const individual = await mkUser({ ...base, firstName: "Ana", lastName: "Gamgzavni", phone: "599123456", email: "user@demo.ge", role: "individual" });

  const owner = await mkUser({ ...base, firstName: "Luka", lastName: "Maghazia", phone: "577222333", email: "company@demo.ge", role: "company", companyRole: "owner" });
  const shop = await mkCompany({
    name: "Demo Shop",
    taxId: "405123456",
    iban: "GE29NB0000000101904917",
    ownerId: owner._id,
    pickupAddresses: [
      { label: "Warehouse", address: "Kazbegi Ave 10", zoneId: tbilisi[1]._id, phone: "577222333" },
      { label: "Showroom", address: "Paliashvili St 44", zoneId: tbilisi[0]._id, phone: "577222334" },
    ],
  });
  await db.users().updateOne({ _id: owner._id }, { $set: { companyId: shop._id } });
  await mkUser({ ...base, firstName: "Mari", lastName: "Operatori", phone: "577222335", email: "staff@demo.ge", role: "company", companyRole: "staff", companyId: shop._id });

  const owner2 = await mkUser({ ...base, firstName: "Tako", lastName: "Fashion", phone: "558444555", email: "fashion@demo.ge", role: "company", companyRole: "owner" });
  const shop2 = await mkCompany({
    name: "Tbilisi Fashion",
    ownerId: owner2._id,
    pickupAddresses: [{ label: "Studio", address: "Tsereteli Ave 116", zoneId: tbilisi[8]._id, phone: "558444555" }],
  });
  await db.users().updateOne({ _id: owner2._id }, { $set: { companyId: shop2._id } });

  /* ---- parcels ---- */
  const courierFor = (zoneId: string) => {
    const z = byId.get(String(zoneId))!;
    if (z.type === "region") return c3._id;
    return tbilisi.slice(0, half).some((t) => String(t._id) === String(zoneId)) ? c1._id : c2._id;
  };
  const tariffs = { tbilisiTariff: 5, regionTariff: 10 };

  // Today's work is weighted toward "in progress"; older parcels are mostly finished.
  const recentStatuses: Status[] = ["CREATED", "PICKUP_ASSIGNED", "PICKUP_ASSIGNED", "PICKED_UP", "AT_HUB", "OUT_FOR_DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED"];
  const olderStatuses: Status[] = ["DELIVERED", "DELIVERED", "DELIVERED", "DELIVERED", "DELIVERED", "FAILED", "RETURNED", "CANCELLED"];

  const TOTAL = 64;
  const now = Date.now();
  for (let i = 0; i < TOTAL; i++) {
    const daysAgo = i < 16 ? 0 : i < 24 ? 1 : int(2, 13);
    const status = daysAgo <= 1 ? pick(recentStatuses) : pick(olderStatuses);
    const owner = pick(["shop", "shop", "shop", "shop2", "shop2", "individual", "guest"] as const);

    const company = owner === "shop" ? shop : owner === "shop2" ? shop2 : null;
    const pickupAddr = company ? pick(company.pickupAddresses) : null;
    const senderZone = pickupAddr?.zoneId ?? pick(tbilisi)._id;
    const recipientZone = rand() < 0.7 ? pick(tbilisi)._id : pick(regions)._id;
    const viaHub = byId.get(String(senderZone))!.type === "region" || byId.get(String(recipientZone))!.type === "region";

    const paymentType: PaymentType = rand() < 0.75 ? "cod" : "prepaid";
    const codAmount = paymentType === "cod" ? int(15, 250) : 0;
    const feePayer: FeePayer = rand() < 0.7 ? "sender" : "recipient";
    const price = calculatePrice({ destinationType: byId.get(String(recipientZone))!.type, paymentType, codAmount, feePayer }, tariffs);

    const senderParty =
      owner === "individual"
        ? { firstName: individual.firstName, lastName: individual.lastName, phone: individual.phone }
        : owner === "guest"
          ? { firstName: pick(FIRST), lastName: pick(LAST), phone: phone() }
          : { firstName: owner === "shop" ? "Luka" : "Tako", lastName: owner === "shop" ? "Maghazia" : "Fashion", phone: pickupAddr!.phone! };

    const created = new Date(now - daysAgo * 86400_000 - int(1, 8) * 3600_000);
    const steps = pathTo(status, viaHub);
    let t = created.getTime();
    const pickupCourierId = steps.includes("PICKUP_ASSIGNED") ? courierFor(senderZone) : undefined;
    const deliveryCourierId = viaHub
      ? steps.includes("AT_HUB") ? courierFor(recipientZone) : undefined
      : pickupCourierId;
    const history = steps.map((s) => {
      t += int(10, 90) * 60_000;
      const actor = ["PICKED_UP", "AT_HUB"].includes(s) ? pickupCourierId : ["OUT_FOR_DELIVERY", "DELIVERED", "FAILED"].includes(s) ? deliveryCourierId : s === "RETURNED" ? admin._id : undefined;
      return { status: s, at: new Date(Math.min(t, now - 60_000)), byUserId: actor, note: s === "FAILED" ? pick(FAIL_REASONS) : s === "PICKUP_ASSIGNED" ? "auto" : undefined };
    });
    const last = history[history.length - 1];

    const parcel = await db.parcels().insertOne({
      trackingNumber: String(100_000_001 + i),
      senderUserId: owner === "individual" ? individual._id : undefined,
      companyId: company?._id,
      isGuest: owner === "guest",
      shopName: company?.name ?? (owner === "guest" ? pick(["Instagram: nini_store", "FB: Handmade Georgia", "FB: Kids Corner", ""]) || undefined : undefined),
      sender: { ...senderParty, address: pickupAddr?.address ?? `${pick(STREETS)} ${int(1, 120)}`, zoneId: senderZone },
      recipient: { firstName: pick(FIRST), lastName: pick(LAST), phone: phone(), address: `${pick(STREETS)} ${int(1, 120)}, apt ${int(1, 60)}`, zoneId: recipientZone },
      description: pick(ITEMS) || undefined,
      paymentType,
      codAmount,
      feePayer,
      ...price,
      notify: pick(["none", "none", "sms", "email"]),
      viaHub,
      status,
      statusHistory: history,
      pickupCourierId,
      deliveryCourierId,
      failReason: status === "FAILED" || status === "RETURNED" ? history.find((h) => h.status === "FAILED")?.note : undefined,
      deliveredAt: status === "DELIVERED" ? last.at : undefined,
      collected:
        status === "DELIVERED" && price.recipientPays > 0
          ? { method: pick(["cash", "cash", "cash", "card", "offline"]), amount: price.recipientPays, at: last.at, courierId: deliveryCourierId! }
          : undefined,
      createdAt: created,
      updatedAt: last.at,
    });

    if (status === "DELIVERED" && price.senderReceives !== 0) {
      await db.ledger().insertOne({
        accountKey: accountKeyForParcel(parcel),
        accountName: parcel.shopName || `${parcel.sender.firstName} ${parcel.sender.lastName}`,
        type: "delivery",
        amount: price.senderReceives,
        parcelId: parcel._id,
        note: `#${parcel.trackingNumber}`,
        createdAt: last.at,
      });
    }
  }
  await db.counters().updateOne({ _id: "tracking" }, { $set: { seq: TOTAL } }, { upsert: true });

  /* ---- a couple of payouts already made ---- */
  for (const [key, name, amount] of [[`company:${shop._id}`, shop.name, 150], [`company:${shop2._id}`, shop2.name, 80]] as const) {
    await db.ledger().insertOne({ accountKey: key, accountName: name, type: "payout", amount: -amount, note: "Bank transfer", byUserId: admin._id, createdAt: new Date(now - 3 * 86400_000) });
  }

  return {
    accounts: ["admin@demo.ge", "courier@demo.ge", "courier3@demo.ge", "courier2@demo.ge (regions)", "user@demo.ge", "company@demo.ge", "staff@demo.ge", "fashion@demo.ge"],
    parcels: TOTAL,
  };
}
