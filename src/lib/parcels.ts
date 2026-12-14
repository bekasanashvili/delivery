import "server-only";
import { ACTIVE_STATUSES, type CollectMethod, type Status } from "./constants";
import { accountKeyForParcel, db, type ParcelDoc, type SettingsDoc } from "./models";

const TRACKING_BASE = 100_000_000;

export async function nextTrackingNumber() {
  await db.counters().updateOne({ _id: "tracking" }, { $inc: { seq: 1 } }, { upsert: true });
  const c = await db.counters().findById("tracking");
  return String(TRACKING_BASE + (c?.seq ?? 1));
}

export async function getSettings(): Promise<SettingsDoc> {
  const s = await db.settings().findById("global");
  return s ?? { _id: "global", tbilisiTariff: 5, regionTariff: 10, tbilisiViaHub: false, hubAddress: "" };
}

/** Number of open parcels per courier id. */
export async function courierLoads(courierIds?: string[]) {
  const loads = await db.parcels().aggregate<{ _id: string | null; n: number }>([
    { $match: { status: { $in: ACTIVE_STATUSES } } },
    { $project: { c: { $setUnion: [["$pickupCourierId"], ["$deliveryCourierId"]] } } },
    { $unwind: "$c" },
    ...(courierIds ? [{ $match: { c: { $in: courierIds } } }] : []),
    { $group: { _id: "$c", n: { $sum: 1 } } },
  ]);
  return new Map(loads.filter((l) => l._id).map((l) => [String(l._id), l.n]));
}

/** Active courier for a zone with the fewest open parcels, or undefined. */
export async function findCourierForZone(zoneId: string) {
  const couriers = await db.users().find({ role: "courier", active: true, zoneIds: zoneId });
  if (!couriers.length) return undefined;
  const ids = couriers.map((c) => c._id);
  const load = await courierLoads(ids);
  ids.sort((a, b) => (load.get(a) ?? 0) - (load.get(b) ?? 0));
  return ids[0];
}

export async function decideViaHub(fromZoneId: string, toZoneId: string, settings: SettingsDoc) {
  const zones = await db.zones().find({ _id: { $in: [fromZoneId, toZoneId] } });
  return zones.some((z) => z.type === "region") || settings.tbilisiViaHub;
}

function push(p: ParcelDoc, status: Status, byUserId?: string, note?: string) {
  p.status = status;
  p.updatedAt = new Date();
  p.statusHistory.push({ status, at: new Date(), ...(byUserId ? { byUserId } : {}), ...(note ? { note } : {}) });
}

/** Called right after a parcel is created: try to give it to a pickup courier. */
export async function autoAssignPickup(p: ParcelDoc) {
  const courier = await findCourierForZone(p.sender.zoneId);
  if (!courier) return;
  p.pickupCourierId = courier;
  if (!p.viaHub) p.deliveryCourierId = courier;
  push(p, "PICKUP_ASSIGNED", undefined, "auto");
}

async function creditSender(p: ParcelDoc) {
  if (!p.senderReceives) return;
  await db.ledger().insertOne({
    accountKey: accountKeyForParcel(p),
    accountName: p.shopName || `${p.sender.firstName} ${p.sender.lastName}`,
    type: "delivery",
    amount: p.senderReceives,
    parcelId: p._id,
    note: `#${p.trackingNumber}`,
    createdAt: new Date(),
  });
}

export class ActionError extends Error {}

async function load(parcelId: string) {
  const p = await db.parcels().findById(parcelId);
  if (!p) throw new ActionError("not_found");
  return p;
}

/* ---------- Courier actions ---------- */
export type CourierAction = "pickup" | "toHub" | "takeFromHub" | "startDelivery" | "deliver" | "fail";

export async function courierAction(
  parcelId: string,
  courierId: string,
  action: CourierAction,
  extra: { method?: CollectMethod; reason?: string } = {},
) {
  const p = await load(parcelId);
  const isPickup = p.pickupCourierId === courierId;
  const isDelivery = p.deliveryCourierId === courierId;

  switch (action) {
    case "pickup":
      if (!isPickup || p.status !== "PICKUP_ASSIGNED") throw new ActionError("invalid");
      push(p, "PICKED_UP", courierId);
      break;
    case "toHub":
      if (!isPickup || p.status !== "PICKED_UP" || !p.viaHub) throw new ActionError("invalid");
      push(p, "AT_HUB", courierId);
      if (!p.deliveryCourierId) p.deliveryCourierId = await findCourierForZone(p.recipient.zoneId);
      break;
    case "takeFromHub":
      if (!isDelivery || p.status !== "AT_HUB") throw new ActionError("invalid");
      push(p, "OUT_FOR_DELIVERY", courierId);
      break;
    case "startDelivery":
      if (!isDelivery || p.status !== "PICKED_UP" || p.viaHub) throw new ActionError("invalid");
      push(p, "OUT_FOR_DELIVERY", courierId);
      break;
    case "deliver":
      if (!isDelivery || p.status !== "OUT_FOR_DELIVERY") throw new ActionError("invalid");
      if (p.recipientPays > 0) {
        if (!extra.method) throw new ActionError("method_required");
        p.collected = { method: extra.method, amount: p.recipientPays, at: new Date(), courierId };
      }
      p.deliveredAt = new Date();
      push(p, "DELIVERED", courierId);
      await creditSender(p);
      break;
    case "fail":
      if (!isDelivery || p.status !== "OUT_FOR_DELIVERY") throw new ActionError("invalid");
      if (!extra.reason?.trim()) throw new ActionError("reason_required");
      p.failReason = extra.reason.trim();
      push(p, "FAILED", courierId, p.failReason);
      break;
  }
  await db.parcels().save(p);
  return p;
}

/* ---------- Admin actions ---------- */
export async function adminAssign(parcelId: string, adminId: string, kind: "pickup" | "delivery", courierId: string | null) {
  const p = await load(parcelId);
  const id = courierId ?? undefined;
  if (kind === "pickup") {
    p.pickupCourierId = id;
    if (!p.viaHub) p.deliveryCourierId = id;
    if (id && p.status === "CREATED") push(p, "PICKUP_ASSIGNED", adminId);
  } else {
    p.deliveryCourierId = id;
  }
  p.updatedAt = new Date();
  await db.parcels().save(p);
}

export async function adminRetry(parcelId: string, adminId: string) {
  const p = await load(parcelId);
  if (p.status !== "FAILED") throw new ActionError("invalid");
  push(p, p.viaHub ? "AT_HUB" : "OUT_FOR_DELIVERY", adminId, "retry");
  await db.parcels().save(p);
}

export async function adminReturn(parcelId: string, adminId: string) {
  const p = await load(parcelId);
  if (!["FAILED", "AT_HUB", "PICKED_UP"].includes(p.status)) throw new ActionError("invalid");
  push(p, "RETURNED", adminId);
  await db.parcels().save(p);
}

export async function cancelParcel(parcelId: string, userId: string, canAccess: (p: ParcelDoc) => boolean) {
  const p = await load(parcelId);
  if (!canAccess(p)) throw new ActionError("not_found");
  if (!["CREATED", "PICKUP_ASSIGNED"].includes(p.status)) throw new ActionError("invalid");
  push(p, "CANCELLED", userId);
  await db.parcels().save(p);
}

/* ---------- Balances ---------- */
export async function balanceFor(accountKey: string) {
  const [r] = await db.ledger().aggregate<{ total: number }>([
    { $match: { accountKey } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  return Math.round((r?.total ?? 0) * 100) / 100;
}

export async function allBalances() {
  return db.ledger().aggregate<{ _id: string; name: string; balance: number; lastAt: Date }>([
    { $sort: { createdAt: 1 } },
    { $group: { _id: "$accountKey", name: { $last: "$accountName" }, balance: { $sum: "$amount" }, lastAt: { $last: "$createdAt" } } },
    { $sort: { balance: -1 } },
  ]);
}
