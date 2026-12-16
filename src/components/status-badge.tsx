"use client";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/client";
import type { Status } from "@/lib/constants";
import { STAGE } from "@/lib/stages";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useT();
  const { icon: Icon, badge } = STAGE[status];
  return (
    <Badge className={cn("h-auto max-w-full gap-1 border-0 font-medium whitespace-normal", badge)}>
      <Icon className="size-3 shrink-0" aria-hidden />
      {t.status[status]}
    </Badge>
  );
}
