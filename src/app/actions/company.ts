"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import type { FormState } from "./auth";

async function requireOwner() {
  const s = await requireRole("company");
  if (s.companyRole !== "owner" || !s.companyId) throw new Error("Only the company owner can do this");
  await dbConnect();
  return s;
}

const staffSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.email(),
  phone: z.string().trim().min(5),
  password: z.string().min(8),
});

export async function addStaffAction(_: FormState, fd: FormData): Promise<FormState> {
  const s = await requireOwner();
  const d = staffSchema.safeParse(Object.fromEntries(fd));
  if (!d.success) return { error: "required" };
  const email = d.data.email.toLowerCase();
  if (await db.users().findOne({ email })) return { error: "emailTaken" };
  const { password, ...profile } = d.data;
  await db.users().insertOne({
    ...profile,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: "company",
    companyId: s.companyId,
    companyRole: "staff",
    active: true,
    createdAt: new Date(),
  });
  revalidatePath("/company/team");
  return { ok: "saved" };
}

export async function removeStaffAction(fd: FormData) {
  const s = await requireOwner();
  await db.users().deleteOne({ _id: String(fd.get("id")), companyId: s.companyId, companyRole: "staff" });
  revalidatePath("/company/team");
}

const addressSchema = z.object({
  label: z.string().trim().min(1),
  address: z.string().trim().min(3),
  zoneId: z.string().regex(/^[a-f\d]{24}$/i),
  phone: z.string().trim().optional(),
});

export async function addAddressAction(_: FormState, fd: FormData): Promise<FormState> {
  const s = await requireOwner();
  const d = addressSchema.safeParse(Object.fromEntries(fd));
  if (!d.success) return { error: "required" };
  await db.companies().updateOne({ _id: s.companyId }, { $push: { pickupAddresses: d.data } });
  revalidatePath("/company/team");
  return { ok: "saved" };
}

export async function removeAddressAction(fd: FormData) {
  const s = await requireOwner();
  await db.companies().updateOne({ _id: s.companyId }, { $pull: { pickupAddresses: { _id: String(fd.get("id")) } } });
  revalidatePath("/company/team");
}

export async function updateCompanyAction(_: FormState, fd: FormData): Promise<FormState> {
  const s = await requireOwner();
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { error: "required" };
  await db.companies().updateOne({ _id: s.companyId }, { $set: { name, taxId: String(fd.get("taxId") ?? "").trim(), iban: String(fd.get("iban") ?? "").trim() } });
  revalidatePath("/company", "layout");
  return { ok: "saved" };
}
