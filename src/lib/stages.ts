import { Ban, CircleCheckBig, ClipboardCheck, PackageCheck, TriangleAlert, Truck, Undo2, UserCheck, Warehouse, type LucideIcon } from "lucide-react";
import type { Status } from "@/lib/constants";

/** One icon and colour per status, shared by the tracking stepper, history and status badges. */
export const STAGE: Record<Status, { icon: LucideIcon; fill: string; ring: string; line: string; text: string; badge: string }> = {
  CREATED: { icon: ClipboardCheck, fill: "bg-sky-600 text-white", ring: "ring-sky-600/25", line: "bg-sky-600", text: "text-sky-700 dark:text-sky-400", badge: "bg-sky-500/12 text-sky-800 dark:text-sky-300" },
  PICKUP_ASSIGNED: { icon: UserCheck, fill: "bg-indigo-600 text-white", ring: "ring-indigo-600/25", line: "bg-indigo-600", text: "text-indigo-700 dark:text-indigo-400", badge: "bg-indigo-500/12 text-indigo-800 dark:text-indigo-300" },
  PICKED_UP: { icon: PackageCheck, fill: "bg-violet-600 text-white", ring: "ring-violet-600/25", line: "bg-violet-600", text: "text-violet-700 dark:text-violet-400", badge: "bg-violet-500/12 text-violet-800 dark:text-violet-300" },
  AT_HUB: { icon: Warehouse, fill: "bg-fuchsia-600 text-white", ring: "ring-fuchsia-600/25", line: "bg-fuchsia-600", text: "text-fuchsia-700 dark:text-fuchsia-400", badge: "bg-fuchsia-500/12 text-fuchsia-800 dark:text-fuchsia-300" },
  OUT_FOR_DELIVERY: { icon: Truck, fill: "bg-amber-500 text-amber-950", ring: "ring-amber-500/30", line: "bg-amber-500", text: "text-amber-700 dark:text-amber-400", badge: "bg-amber-500/15 text-amber-900 dark:text-amber-300" },
  DELIVERED: { icon: CircleCheckBig, fill: "bg-emerald-600 text-white", ring: "ring-emerald-600/25", line: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-400", badge: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300" },
  FAILED: { icon: TriangleAlert, fill: "bg-red-600 text-white", ring: "ring-red-600/25", line: "bg-red-600", text: "text-red-700 dark:text-red-400", badge: "bg-red-500/12 text-red-800 dark:text-red-300" },
  RETURNED: { icon: Undo2, fill: "bg-orange-600 text-white", ring: "ring-orange-600/25", line: "bg-orange-600", text: "text-orange-700 dark:text-orange-400", badge: "bg-orange-500/12 text-orange-900 dark:text-orange-300" },
  CANCELLED: { icon: Ban, fill: "bg-zinc-500 text-white", ring: "ring-zinc-500/25", line: "bg-zinc-500", text: "text-zinc-600 dark:text-zinc-400", badge: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400" },
};

/**
 * The stages to draw for a parcel and which one it is on.
 * Normal path: registered → courier assigned → picked up → (hub) → on the way → delivered.
 * FAILED takes the "on the way" slot; RETURNED/CANCELLED end the path after the last stage reached.
 */
export function stagePath(status: Status, viaHub: boolean, history: Status[]): { path: Status[]; current: number } {
  // Show the hub stage if the route plans it or the parcel was actually there.
  const hub = viaHub || status === "AT_HUB" || history.includes("AT_HUB");
  const full: Status[] = ["CREATED", "PICKUP_ASSIGNED", "PICKED_UP", ...(hub ? (["AT_HUB"] as Status[]) : []), "OUT_FOR_DELIVERY", "DELIVERED"];
  if (status === "RETURNED" || status === "CANCELLED") {
    const reached = Math.max(0, ...history.map((h) => full.indexOf(h === "FAILED" ? "OUT_FOR_DELIVERY" : h)));
    const path = [...full.slice(0, reached + 1), status];
    return { path, current: path.length - 1 };
  }
  if (status === "FAILED") {
    const path = full.map((s) => (s === "OUT_FOR_DELIVERY" ? "FAILED" : s));
    return { path, current: path.indexOf("FAILED") };
  }
  return { path: full, current: full.indexOf(status) };
}
