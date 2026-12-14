import { getStore, type Collection, type CollectionName } from "./store";
import type { CollectMethod, FeePayer, NotifyChannel, PaymentType, Role, Status, ZoneType } from "./constants";

/* All ids are 24-character hex strings. Dates are Date objects. */

export type UserDoc = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: Role;
  companyId?: string;
  companyRole?: "owner" | "staff";
  zoneIds?: string[]; // couriers
  active: boolean;
  createdAt: Date;
};

export type AddressDoc = { _id: string; label: string; address: string; zoneId: string; phone?: string };

export type CompanyDoc = {
  _id: string;
  name: string;
  taxId?: string;
  iban?: string;
  ownerId: string;
  pickupAddresses: AddressDoc[];
  createdAt: Date;
};

export type ZoneDoc = { _id: string; name_ka: string; name_en: string; type: ZoneType; order: number; active: boolean };

export type SettingsDoc = {
  _id: string; // "global"
  tbilisiTariff: number;
  regionTariff: number;
  /** When false, Tbilisi→Tbilisi parcels skip the hub (same courier picks up and delivers). */
  tbilisiViaHub: boolean;
  hubAddress: string;
};

export type CounterDoc = { _id: string; seq: number };

export type PartyDoc = { firstName: string; lastName: string; phone: string; email?: string; address: string; zoneId: string };
export type HistoryDoc = { status: Status; at: Date; byUserId?: string; note?: string };

export type ParcelDoc = {
  _id: string;
  trackingNumber: string;
  senderUserId?: string;
  companyId?: string;
  isGuest: boolean;
  shopName?: string;
  sender: PartyDoc;
  recipient: PartyDoc;
  description?: string;
  paymentType: PaymentType;
  codAmount: number;
  feePayer: FeePayer;
  tariff: number;
  recipientPays: number;
  senderReceives: number;
  notify: NotifyChannel;
  viaHub: boolean;
  status: Status;
  statusHistory: HistoryDoc[];
  pickupCourierId?: string;
  deliveryCourierId?: string;
  collected?: { method: CollectMethod; amount: number; at: Date; courierId: string };
  failReason?: string;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * One entry per money movement for a sender account. Balance = sum(amount).
 *  - "delivery": +senderReceives when a parcel is delivered (negative when the sender pays the fee)
 *  - "payout":   −amount when an admin records a bank transfer to the sender
 */
export type LedgerDoc = {
  _id: string;
  accountKey: string; // "user:<id>" | "company:<id>" | "guest:<phone>"
  accountName: string;
  type: "delivery" | "payout" | "adjustment";
  amount: number;
  parcelId?: string;
  note?: string;
  byUserId?: string;
  createdAt: Date;
};

const col = <T extends { _id: string }>(name: CollectionName) => (): Collection<T> => getStore().collection<T>(name);

export const db = {
  users: col<UserDoc>("users"),
  companies: col<CompanyDoc>("companies"),
  zones: col<ZoneDoc>("zones"),
  settings: col<SettingsDoc>("settings"),
  counters: col<CounterDoc>("counters"),
  parcels: col<ParcelDoc>("parcels"),
  ledger: col<LedgerDoc>("ledger"),
};

export function accountKeyForParcel(p: Pick<ParcelDoc, "companyId" | "senderUserId" | "sender">) {
  if (p.companyId) return `company:${p.companyId}`;
  if (p.senderUserId) return `user:${p.senderUserId}`;
  return `guest:${p.sender.phone}`;
}
