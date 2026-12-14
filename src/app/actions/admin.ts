"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { ActionError, adminAssign, adminRetry, adminReturn } from "@/lib/parcels";
import { ZONE_TYPES } from "@/lib/constants";
import type { FormState } from "./auth";

const oid = /^[a-f\d]{24}$/i;

async function admin() {
  const s = await requireRole("admin");
  await dbConnect();
  return s;
}

async function safe(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    if (!(e instanceof ActionError)) throw e;
  }
}

/* ---------- Parcels ---------- */
export async function assignCourierAction(fd: FormData) {
  const s = await admin();
  const kind = fd.get("kind") === "delivery" ? "delivery" : "pickup";
  const courierId = String(fd.get("courierId") ?? "");
  await safe(() => adminAssign(String(fd.get("id")), s.sub, kind, oid.test(courierId) ? courierId : null));
  revalidatePath("/admin", "layout");
}

export async function retryParcelAction(fd: FormData) {
  const s = await admin();
  await safe(() => adminRetry(String(fd.get("id")), s.sub));
  revalidatePath("/admin", "layout");
}

export async function returnParcelAction(fd: FormData) {
  const s = await admin();
  await safe(() => adminReturn(String(fd.get("id")), s.sub));
  revalidatePath("/admin", "layout");
}

/* ---------- Couriers ---------- */
const courierSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.email(),
  phone: z.string().trim().min(5),
  password: z.string().min(8),
});

export async function addCourierAction(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const d = courierSchema.safeParse(Object.fromEntries(fd));
  if (!d.success) return { error: "required" };
  const email = d.data.email.toLowerCase();
  if (await db.users().findOne({ email })) return { error: "emailTaken" };
  const { password, ...profile } = d.data;
  await db.users().insertOne({
    ...profile,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: "courier",
    zoneIds: fd.getAll("zoneIds").map(String).filter((z) => oid.test(z)),
    active: true,
    createdAt: new Date(),
  });
  revalidatePath("/admin/couriers");
  return { ok: "saved" };
}

export async function updateCourierAction(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  await db.users().updateOne({ _id: String(fd.get("id")), role: "courier" }, { $set: { zoneIds: fd.getAll("zoneIds").map(String).filter((z) => oid.test(z)), active: fd.get("active") === "on" } });
  revalidatePath("/admin/couriers");
  return { ok: "saved" };
}

/* ---------- Zones ---------- */
export async function addZoneAction(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const d = z
    .object({ name_ka: z.string().trim().min(1), name_en: z.string().trim().min(1), type: z.enum(ZONE_TYPES) })
    .safeParse(Object.fromEntries(fd));
  if (!d.success) return { error: "required" };
  await db.zones().insertOne({ ...d.data, order: (await db.zones().countDocuments()) + 1, active: true });
  revalidatePath("/admin/zones");
  return { ok: "saved" };
}

export async function toggleZoneAction(fd: FormData) {
  await admin();
  const zone = await db.zones().findById(String(fd.get("id")));
  if (zone) await db.zones().updateOne({ _id: zone._id }, { $set: { active: !zone.active } });
  revalidatePath("/admin/zones");
}

/* ---------- Payouts ---------- */
export async function recordPayoutAction(_: FormState, fd: FormData): Promise<FormState> {
  const s = await admin();
  const amount = Number(fd.get("amount"));
  const accountKey = String(fd.get("accountKey") ?? "");
  if (!(amount > 0) || !/^(user|company|guest):/.test(accountKey)) return { error: "required" };
  await db.ledger().insertOne({
    createdAt: new Date(),
    accountKey,
    accountName: String(fd.get("accountName") ?? accountKey),
    type: "payout",
    amount: -Math.round(amount * 100) / 100,
    note: String(fd.get("note") ?? "").trim() || undefined,
    byUserId: s.sub,
  });
  revalidatePath("/admin/payouts");
  return { ok: "saved" };
}

/* ---------- Settings ---------- */
export async function updateSettingsAction(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const d = z
    .object({ tbilisiTariff: z.coerce.number().min(0).max(1000), regionTariff: z.coerce.number().min(0).max(1000) })
    .safeParse(Object.fromEntries(fd));
  if (!d.success) return { error: "required" };
  await db.settings().updateOne({ _id: "global" }, { $set: { ...d.data, tbilisiViaHub: fd.get("tbilisiViaHub") === "on", hubAddress: String(fd.get("hubAddress") ?? "").trim() } }, { upsert: true });
  revalidatePath("/", "layout");
  return { ok: "saved" };
}
