"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { ActionError, courierAction, type CourierAction } from "@/lib/parcels";
import { COLLECT_METHODS, type CollectMethod } from "@/lib/constants";

const ACTIONS: CourierAction[] = ["pickup", "toHub", "takeFromHub", "startDelivery", "deliver", "fail"];

export async function courierActionAction(fd: FormData): Promise<{ error?: string }> {
  const s = await requireRole("courier");
  const action = String(fd.get("action")) as CourierAction;
  if (!ACTIONS.includes(action)) return { error: "invalid" };
  const method = String(fd.get("method") ?? "");
  await dbConnect();
  try {
    await courierAction(String(fd.get("id")), s.sub, action, {
      method: (COLLECT_METHODS as readonly string[]).includes(method) ? (method as CollectMethod) : undefined,
      reason: String(fd.get("reason") ?? ""),
    });
  } catch (e) {
    if (e instanceof ActionError) return { error: e.message };
    throw e;
  }
  revalidatePath("/courier");
  return {};
}
