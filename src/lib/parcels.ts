import "server-only";
import { Types } from "mongoose";
import { ACTIVE_STATUSES, type CollectMethod, type Status } from "./constants";
import { Counter, Ledger, Parcel, Settings, User, Zone, accountKeyForParcel, type ParcelDoc, type SettingsDoc } from "./models";

const TRACKING_BASE = 100_000_000;

export async function nextTrackingNumber() {
  const c = await Counter.findOneAndUpdate({ _id: "tracking" }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return String(TRACKING_BASE + c!.seq);
}

export async function getSettings(): Promise<SettingsDoc> {
  const s = await Settings.findById("global").lean();
  return s ?? { _id: "global", tbilisiTariff: 5, regionTariff: 10, tbilisiViaHub: false, hubAddress: "" };
}

/** Active courier for a zone with the fewest open parcels, or null. */
export async function findCourierForZone(zoneId: Types.ObjectId | string) {
  const couriers = await User.find({ role: "courier", active: true, zoneIds: zoneId }, { _id: 1 }).lean();
  if (!couriers.length) return null;
  const ids = couriers.map((c) => c._id);
  const loads = await Parcel.aggregate<{ _id: Types.ObjectId; n: number }>([
    {
      $match: {
        status: { $in: ACTIVE_STATUSES },
        $or: [{ pickupCourierId: { $in: ids } }, { deliveryCourierId: { $in: ids } }],
      },
    },
    { $project: { c: { $setUnion: [["$pickupCourierId"], ["$deliveryCourierId"]] } } },
    { $unwind: "$c" },
    { $match: { c: { $in: ids } } },
    { $group: { _id: "$c", n: { $sum: 1 } } },
  ]);
  const load = new Map(loads.map((l) => [String(l._id), l.n]));
  ids.sort((a, b) => (load.get(String(a)) ?? 0) - (load.get(String(b)) ?? 0));
  return ids[0];
}

export async function decideViaHub(fromZoneId: string, toZoneId: string, settings: SettingsDoc) {
  const zones = await Zone.find({ _id: { $in: [fromZoneId, toZoneId] } }, { type: 1 }).lean();
  const anyRegion = zones.some((z) => z.type === "region");
  return anyRegion || settings.tbilisiViaHub;
}

type ParcelLike = InstanceType<typeof Parcel>;

function push(p: ParcelLike, status: Status, byUserId?: string, note?: string) {
  p.status = status;
  p.statusHistory.push({ status, at: new Date(), byUserId: byUserId ? new Types.ObjectId(byUserId) : undefined, note });
}

/** Called right after a parcel is created: try to give it to a pickup courier. */
export async function autoAssignPickup(p: ParcelLike) {
  const courier = await findCourierForZone(p.sender.zoneId);
  if (!courier) return;
  p.pickupCourierId = courier;
  if (!p.viaHub) p.deliveryCourierId = courier;
  push(p, "PICKUP_ASSIGNED", undefined, "auto");
}

async function autoAssignDelivery(p: ParcelLike) {
  const courier = await findCourierForZone(p.recipient.zoneId);
  if (courier) p.deliveryCourierId = courier;
}

async function creditSender(p: ParcelLike) {
  if (!p.senderReceives) return;
  const name = p.shopName || `${p.sender.firstName} ${p.sender.lastName}`;
  await Ledger.create({
    accountKey: accountKeyForParcel(p as unknown as ParcelDoc),
    accountName: name,
    type: "delivery",
    amount: p.senderReceives,
    parcelId: p._id,
    note: `#${p.trackingNumber}`,
  });
}

export class ActionError extends Error {}

/* ---------- Courier actions ---------- */
export type CourierAction = "pickup" | "toHub" | "takeFromHub" | "startDelivery" | "deliver" | "fail";

export async function courierAction(
  parcelId: string,
  courierId: string,
  action: CourierAction,
  extra: { method?: CollectMethod; reason?: string } = {},
) {
  const p = await Parcel.findById(parcelId);
  if (!p) throw new ActionError("not_found");
  const isPickup = String(p.pickupCourierId) === courierId;
  const isDelivery = String(p.deliveryCourierId) === courierId;

  switch (action) {
    case "pickup":
      if (!isPickup || p.status !== "PICKUP_ASSIGNED") throw new ActionError("invalid");
      push(p, "PICKED_UP", courierId);
      break;
    case "toHub":
      if (!isPickup || p.status !== "PICKED_UP" || !p.viaHub) throw new ActionError("invalid");
      push(p, "AT_HUB", courierId);
      if (!p.deliveryCourierId) await autoAssignDelivery(p);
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
        p.collected = { method: extra.method, amount: p.recipientPays, at: new Date(), courierId: new Types.ObjectId(courierId) };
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
  await p.save();
  return p;
}

/* ---------- Admin actions ---------- */
export async function adminAssign(parcelId: string, adminId: string, kind: "pickup" | "delivery", courierId: string | null) {
  const p = await Parcel.findById(parcelId);
  if (!p) throw new ActionError("not_found");
  const id = courierId ? new Types.ObjectId(courierId) : undefined;
  if (kind === "pickup") {
    p.pickupCourierId = id;
    if (!p.viaHub) p.deliveryCourierId = id;
    if (id && p.status === "CREATED") push(p, "PICKUP_ASSIGNED", adminId);
  } else {
    p.deliveryCourierId = id;
  }
  await p.save();
}

export async function adminRetry(parcelId: string, adminId: string) {
  const p = await Parcel.findById(parcelId);
  if (!p || p.status !== "FAILED") throw new ActionError("invalid");
  push(p, p.viaHub ? "AT_HUB" : "OUT_FOR_DELIVERY", adminId, "retry");
  await p.save();
}

export async function adminReturn(parcelId: string, adminId: string) {
  const p = await Parcel.findById(parcelId);
  if (!p || !["FAILED", "AT_HUB", "PICKED_UP"].includes(p.status)) throw new ActionError("invalid");
  push(p, "RETURNED", adminId);
  await p.save();
}

export async function cancelParcel(parcelId: string, userId: string, canAccess: (p: ParcelLike) => boolean) {
  const p = await Parcel.findById(parcelId);
  if (!p || !canAccess(p)) throw new ActionError("not_found");
  if (!["CREATED", "PICKUP_ASSIGNED"].includes(p.status)) throw new ActionError("invalid");
  push(p, "CANCELLED", userId);
  await p.save();
}

/* ---------- Balances ---------- */
export async function balanceFor(accountKey: string) {
  const [r] = await Ledger.aggregate<{ total: number }>([
    { $match: { accountKey } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  return Math.round((r?.total ?? 0) * 100) / 100;
}

export async function allBalances() {
  return Ledger.aggregate<{ _id: string; name: string; balance: number; lastAt: Date }>([
    { $sort: { createdAt: 1 } },
    { $group: { _id: "$accountKey", name: { $last: "$accountName" }, balance: { $sum: "$amount" }, lastAt: { $last: "$createdAt" } } },
    { $sort: { balance: -1 } },
  ]);
}
