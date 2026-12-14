"use client";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/client";
import type { Status } from "@/lib/constants";
import { cn } from "@/lib/utils";

const COLORS: Record<Status, string> = {
  CREATED: "bg-slate-500/12 text-slate-700 dark:text-slate-300",
  PICKUP_ASSIGNED: "bg-sky-500/12 text-sky-800 dark:text-sky-300",
  PICKED_UP: "bg-indigo-500/12 text-indigo-800 dark:text-indigo-300",
  AT_HUB: "bg-violet-500/12 text-violet-800 dark:text-violet-300",
  OUT_FOR_DELIVERY: "bg-amber-500/15 text-amber-900 dark:text-amber-300",
  DELIVERED: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300",
  FAILED: "bg-red-500/12 text-red-800 dark:text-red-300",
  RETURNED: "bg-orange-500/12 text-orange-900 dark:text-orange-300",
  CANCELLED: "bg-zinc-500/10 text-zinc-500 dark:text-zinc-400",
};

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useT();
  return <Badge className={cn("border-0 font-medium", COLORS[status])}>{t.status[status]}</Badge>;
}
