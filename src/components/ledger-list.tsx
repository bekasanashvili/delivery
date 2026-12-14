import { getT } from "@/lib/i18n/server";
import { fmtDate, gel } from "@/lib/format";
import type { LedgerDoc } from "@/lib/models";
import { cn } from "@/lib/utils";

export async function LedgerList({ entries }: { entries: LedgerDoc[] }) {
  const { t, lang } = await getT();
  if (!entries.length) return <p className="text-sm text-muted-foreground">—</p>;
  return (
    <ul className="divide-y rounded-xl border bg-card text-sm">
      {entries.map((e) => (
        <li key={String(e._id)} className="flex items-center justify-between gap-3 px-4 py-2.5">
          <div>
            <p>{t.dash[e.type as "delivery" | "payout" | "adjustment"]} {e.note && <span className="text-muted-foreground">· {e.note}</span>}</p>
            <p className="text-xs text-muted-foreground">{fmtDate(e.createdAt, lang)}</p>
          </div>
          <span className={cn("tabular-nums font-medium", e.amount < 0 ? "text-destructive" : "text-primary")}>
            {e.amount > 0 ? "+" : ""}{gel(e.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}
