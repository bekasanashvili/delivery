import "server-only";
import { Zone, type ParcelDoc } from "./models";
import { zoneName } from "./zones";
import type { Lang } from "./i18n/dictionaries";
import type { Status } from "./constants";

export type ParcelRow = {
  id: string;
  trackingNumber: string;
  createdAt: string;
  status: Status;
  senderName: string;
  shopName?: string;
  recipientName: string;
  recipientPhone: string;
  fromZone: string;
  toZone: string;
  recipientPays: number;
  senderReceives: number;
  viaHub: boolean;
  pickupCourierId?: string;
  deliveryCourierId?: string;
  failReason?: string;
};

/** Converts lean parcel docs into plain, serializable table rows. */
export async function toRows(parcels: ParcelDoc[], lang: Lang): Promise<ParcelRow[]> {
  const ids = [...new Set(parcels.flatMap((p) => [String(p.sender.zoneId), String(p.recipient.zoneId)]))];
  const zones = new Map((await Zone.find({ _id: { $in: ids } }).lean()).map((z) => [String(z._id), z]));
  return parcels.map((p) => ({
    id: String(p._id),
    trackingNumber: p.trackingNumber,
    createdAt: new Date(p.createdAt).toISOString(),
    status: p.status as Status,
    senderName: `${p.sender.firstName} ${p.sender.lastName}`,
    shopName: p.shopName ?? undefined,
    recipientName: `${p.recipient.firstName} ${p.recipient.lastName}`,
    recipientPhone: p.recipient.phone,
    fromZone: zoneName(zones.get(String(p.sender.zoneId)), lang),
    toZone: zoneName(zones.get(String(p.recipient.zoneId)), lang),
    recipientPays: p.recipientPays,
    senderReceives: p.senderReceives,
    viaHub: p.viaHub,
    pickupCourierId: p.pickupCourierId ? String(p.pickupCourierId) : undefined,
    deliveryCourierId: p.deliveryCourierId ? String(p.deliveryCourierId) : undefined,
    failReason: p.failReason ?? undefined,
  }));
}
