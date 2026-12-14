export const APP_NAME = "Delivery";

export const ROLES = ["individual", "company", "courier", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const STATUSES = [
  "CREATED",
  "PICKUP_ASSIGNED",
  "PICKED_UP",
  "AT_HUB",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
  "RETURNED",
  "CANCELLED",
] as const;
export type Status = (typeof STATUSES)[number];

export const ACTIVE_STATUSES: Status[] = ["CREATED", "PICKUP_ASSIGNED", "PICKED_UP", "AT_HUB", "OUT_FOR_DELIVERY", "FAILED"];
export const FINAL_STATUSES: Status[] = ["DELIVERED", "RETURNED", "CANCELLED"];

export const PAYMENT_TYPES = ["prepaid", "cod"] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

/** Who pays the delivery fee. "sender" = deducted from the sender's balance/payout. */
export const FEE_PAYERS = ["sender", "recipient"] as const;
export type FeePayer = (typeof FEE_PAYERS)[number];

export const COLLECT_METHODS = ["cash", "card", "offline"] as const;
export type CollectMethod = (typeof COLLECT_METHODS)[number];

export const NOTIFY_CHANNELS = ["none", "sms", "email"] as const;
export type NotifyChannel = (typeof NOTIFY_CHANNELS)[number];

export const ZONE_TYPES = ["tbilisi", "region"] as const;
export type ZoneType = (typeof ZONE_TYPES)[number];
