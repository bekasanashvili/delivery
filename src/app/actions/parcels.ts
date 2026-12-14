"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { getSession, requireRole } from "@/lib/auth";
import { db, type ParcelDoc } from "@/lib/models";
import { newId } from "@/lib/store";
import { calculatePrice } from "@/lib/pricing";
import {
  ActionError,
  autoAssignPickup,
  cancelParcel,
  decideViaHub,
  getSettings,
  nextTrackingNumber,
} from "@/lib/parcels";
import { FEE_PAYERS, NOTIFY_CHANNELS, PAYMENT_TYPES } from "@/lib/constants";
import type { FormState } from "./auth";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const party = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(5).max(30),
  email: z.union([z.email(), z.literal("")]).optional(),
  address: z.string().trim().min(3).max(300),
  zoneId: objectId,
});

const parcelSchema = z.object({
  sender: party,
  recipient: party,
  shopName: z.string().trim().max(120).optional(),
  description: z.string().trim().max(300).optional(),
  paymentType: z.enum(PAYMENT_TYPES),
  codAmount: z.coerce.number().min(0).max(100000).default(0),
  feePayer: z.enum(FEE_PAYERS),
  notify: z.enum(NOTIFY_CHANNELS).default("none"),
});

/** Turns "sender.firstName" style keys into nested objects. */
function nest(fd: FormData) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of fd) {
    if (k.startsWith("$")) continue;
    const [a, b] = k.split(".");
    if (b) ((out[a] ??= {}) as Record<string, unknown>)[b] = v;
    else out[a] = v;
  }
  return out;
}

export async function createParcelAction(_: FormState, fd: FormData): Promise<FormState> {
  const session = await getSession();
  if (session && (session.role === "courier" || session.role === "admin")) return { error: "denied" };

  const parsed = parcelSchema.safeParse(nest(fd));
  if (!parsed.success) return { error: "required" };
  const d = parsed.data;
  if (d.paymentType === "cod" && d.codAmount <= 0) return { error: "required" };

  await dbConnect();
  const [settings, toZone, fromZone] = await Promise.all([
    getSettings(),
    db.zones().findById(d.recipient.zoneId),
    db.zones().findById(d.sender.zoneId),
  ]);
  if (!toZone || !fromZone) return { error: "required" };

  const price = calculatePrice(
    { destinationType: toZone.type, paymentType: d.paymentType, codAmount: d.codAmount, feePayer: d.feePayer },
    settings,
  );

  let companyId: string | undefined;
  let shopName = d.shopName || undefined;
  if (session?.role === "company" && session.companyId) {
    companyId = session.companyId;
    if (!shopName) shopName = (await db.companies().findById(companyId))?.name;
  }

  const now = new Date();
  const parcel: ParcelDoc = {
    _id: newId(),
    trackingNumber: await nextTrackingNumber(),
    senderUserId: session?.sub,
    companyId,
    isGuest: !session,
    shopName,
    sender: { ...d.sender, email: d.sender.email || undefined },
    recipient: { ...d.recipient, email: d.recipient.email || undefined },
    description: d.description,
    paymentType: d.paymentType,
    codAmount: d.paymentType === "cod" ? d.codAmount : 0,
    feePayer: d.feePayer,
    notify: d.notify,
    ...price,
    viaHub: await decideViaHub(d.sender.zoneId, d.recipient.zoneId, settings),
    status: "CREATED",
    statusHistory: [{ status: "CREATED", at: now, ...(session ? { byUserId: session.sub } : {}) }],
    createdAt: now,
    updatedAt: now,
  };
  await autoAssignPickup(parcel);
  await db.parcels().insertOne(parcel);
  redirect(`/track/${parcel.trackingNumber}?created=1`);
}

export async function cancelParcelAction(fd: FormData) {
  const s = await requireRole("individual", "company");
  await dbConnect();
  try {
    await cancelParcel(String(fd.get("id")), s.sub, (p) =>
      s.role === "company" ? String(p.companyId) === s.companyId : String(p.senderUserId) === s.sub,
    );
  } catch (e) {
    if (!(e instanceof ActionError)) throw e;
  }
  revalidatePath(s.role === "company" ? "/company" : "/dashboard");
}
