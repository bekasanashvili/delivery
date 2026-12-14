import mongoose, { Schema, type InferSchemaType, type Model, Types } from "mongoose";
import { COLLECT_METHODS, FEE_PAYERS, NOTIFY_CHANNELS, PAYMENT_TYPES, ROLES, STATUSES, ZONE_TYPES } from "./constants";

// `schema` is typed loosely on purpose: comparing an inferred Schema type against
// the generic `Schema` makes the TypeScript checker run out of memory.
function model<T>(name: string, schema: unknown): Model<T> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema as any);
}

/* ---------- Users ---------- */
const userSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true },
    // company users
    companyId: { type: Schema.Types.ObjectId, ref: "Company" },
    companyRole: { type: String, enum: ["owner", "staff"] },
    // couriers
    zoneIds: [{ type: Schema.Types.ObjectId, ref: "Zone" }],
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const User = model<UserDoc>("User", userSchema);

/* ---------- Companies ---------- */
const addressSchema = new Schema({
  label: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  zoneId: { type: Schema.Types.ObjectId, ref: "Zone", required: true },
  phone: { type: String, trim: true },
});
const companySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    taxId: { type: String, trim: true },
    iban: { type: String, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    pickupAddresses: [addressSchema],
  },
  { timestamps: true },
);
export type CompanyDoc = InferSchemaType<typeof companySchema> & { _id: Types.ObjectId };
export const Company = model<CompanyDoc>("Company", companySchema);

/* ---------- Zones ---------- */
const zoneSchema = new Schema({
  name_ka: { type: String, required: true },
  name_en: { type: String, required: true },
  type: { type: String, enum: ZONE_TYPES, required: true },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
});
export type ZoneDoc = InferSchemaType<typeof zoneSchema> & { _id: Types.ObjectId };
export const Zone = model<ZoneDoc>("Zone", zoneSchema);

/* ---------- Settings (single document, _id "global") ---------- */
const settingsSchema = new Schema({
  _id: { type: String, default: "global" },
  tbilisiTariff: { type: Number, default: 5 },
  regionTariff: { type: Number, default: 10 },
  /** When false, Tbilisi→Tbilisi parcels skip the hub (same courier picks up and delivers). */
  tbilisiViaHub: { type: Boolean, default: false },
  hubAddress: { type: String, default: "" },
});
export type SettingsDoc = InferSchemaType<typeof settingsSchema>;
export const Settings = model<SettingsDoc>("Settings", settingsSchema);

/* ---------- Counters (tracking numbers) ---------- */
const counterSchema = new Schema({ _id: String, seq: Number });
export const Counter = model<{ _id: string; seq: number }>("Counter", counterSchema);

/* ---------- Parcels ---------- */
const partySchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    zoneId: { type: Schema.Types.ObjectId, ref: "Zone", required: true },
  },
  { _id: false },
);

const historySchema = new Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    at: { type: Date, default: Date.now },
    byUserId: { type: Schema.Types.ObjectId, ref: "User" },
    note: String,
  },
  { _id: false },
);

const parcelSchema = new Schema(
  {
    trackingNumber: { type: String, required: true, unique: true },
    // owner: a registered individual, a company, or a guest (no account)
    senderUserId: { type: Schema.Types.ObjectId, ref: "User" },
    companyId: { type: Schema.Types.ObjectId, ref: "Company" },
    isGuest: { type: Boolean, default: false },
    shopName: { type: String, trim: true },

    sender: { type: partySchema, required: true },
    recipient: { type: partySchema, required: true },
    description: { type: String, trim: true },

    paymentType: { type: String, enum: PAYMENT_TYPES, required: true },
    codAmount: { type: Number, default: 0 },
    feePayer: { type: String, enum: FEE_PAYERS, required: true },
    tariff: { type: Number, required: true },
    recipientPays: { type: Number, required: true },
    senderReceives: { type: Number, required: true },
    notify: { type: String, enum: NOTIFY_CHANNELS, default: "none" },

    viaHub: { type: Boolean, required: true },
    status: { type: String, enum: STATUSES, default: "CREATED", index: true },
    statusHistory: [historySchema],

    pickupCourierId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    deliveryCourierId: { type: Schema.Types.ObjectId, ref: "User", index: true },

    collected: {
      method: { type: String, enum: COLLECT_METHODS },
      amount: Number,
      at: Date,
      courierId: { type: Schema.Types.ObjectId, ref: "User" },
    },
    failReason: String,
    deliveredAt: Date,
  },
  { timestamps: true },
);
parcelSchema.index({ senderUserId: 1, createdAt: -1 });
parcelSchema.index({ companyId: 1, createdAt: -1 });
export type ParcelDoc = InferSchemaType<typeof parcelSchema> & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };
export const Parcel = model<ParcelDoc>("Parcel", parcelSchema);

/* ---------- Ledger (money owed to senders) ---------- */
/**
 * One entry per money movement for a sender account. Balance = sum(amount).
 *  - "delivery": +senderReceives when a parcel is delivered (may be negative when the sender pays the fee)
 *  - "payout":   −amount when an admin records a bank transfer to the sender
 */
const ledgerSchema = new Schema(
  {
    accountKey: { type: String, required: true, index: true }, // "user:<id>" | "company:<id>" | "guest:<phone>"
    accountName: { type: String, required: true },
    type: { type: String, enum: ["delivery", "payout", "adjustment"], required: true },
    amount: { type: Number, required: true },
    parcelId: { type: Schema.Types.ObjectId, ref: "Parcel" },
    note: String,
    byUserId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
export type LedgerDoc = InferSchemaType<typeof ledgerSchema> & { _id: Types.ObjectId; createdAt: Date };
export const Ledger = model<LedgerDoc>("Ledger", ledgerSchema);

export function accountKeyForParcel(p: Pick<ParcelDoc, "companyId" | "senderUserId" | "sender">) {
  if (p.companyId) return `company:${p.companyId}`;
  if (p.senderUserId) return `user:${p.senderUserId}`;
  return `guest:${p.sender.phone}`;
}
