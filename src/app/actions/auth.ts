"use server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { endSession, startSession } from "@/lib/auth";
import { newId } from "@/lib/store";
import { homeForRole, type SessionPayload } from "@/lib/session";
import { LANG_COOKIE } from "@/lib/i18n/server";

export type FormState = { error?: string; ok?: string } | undefined;

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : null;
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").toLowerCase().trim();
  const password = String(fd.get("password") ?? "");
  await dbConnect();
  const user = await db.users().findOne({ email });
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) return { error: "invalid" };
  const payload: SessionPayload = {
    sub: String(user._id),
    role: user.role,
    name: `${user.firstName} ${user.lastName}`.trim(),
    companyId: user.companyId ? String(user.companyId) : undefined,
    companyRole: user.companyRole ?? undefined,
  };
  await startSession(payload);
  redirect(safeNext(fd.get("next")) ?? homeForRole(user.role));
}

const registerSchema = z.object({
  type: z.enum(["individual", "company"]),
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.email(),
  phone: z.string().trim().min(5),
  password: z.string().min(8),
  companyName: z.string().trim().optional(),
  taxId: z.string().trim().optional(),
});

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "required" };
  const d = parsed.data;
  if (d.type === "company" && !d.companyName) return { error: "required" };
  await dbConnect();
  const email = d.email.toLowerCase();
  if (await db.users().findOne({ email })) return { error: "emailTaken" };

  const userId = newId();
  let companyId: string | undefined;
  if (d.type === "company") {
    const company = await db.companies().insertOne({
      name: d.companyName!,
      taxId: d.taxId || undefined,
      ownerId: userId,
      pickupAddresses: [],
      createdAt: new Date(),
    });
    companyId = company._id;
  }
  const user = await db.users().insertOne({
    _id: userId,
    firstName: d.firstName,
    lastName: d.lastName,
    email,
    phone: d.phone,
    passwordHash: await bcrypt.hash(d.password, 10),
    role: d.type,
    active: true,
    createdAt: new Date(),
    ...(companyId ? { companyId, companyRole: "owner" as const } : {}),
  });
  await startSession({
    sub: String(user._id),
    role: user.role,
    name: `${user.firstName} ${user.lastName}`,
    companyId: user.companyId ? String(user.companyId) : undefined,
    companyRole: user.companyRole ?? undefined,
  });
  redirect(homeForRole(user.role));
}

export async function logoutAction() {
  await endSession();
  redirect("/");
}

export async function setLangAction(fd: FormData) {
  const lang = fd.get("lang") === "en" ? "en" : "ka";
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
