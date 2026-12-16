import { cn } from "@/lib/utils";

// Same colour per stage as the tracking page: sky = registered, violet = in progress,
// amber = waiting, emerald = delivered, red = failed, gold = money.
const TONES = {
  sky: { box: "border-sky-600/30 bg-sky-600/8", dot: "bg-sky-600", num: "text-sky-700 dark:text-sky-400" },
  violet: { box: "border-violet-600/30 bg-violet-600/8", dot: "bg-violet-600", num: "text-violet-700 dark:text-violet-400" },
  amber: { box: "border-amber-500/40 bg-amber-500/10", dot: "bg-amber-500", num: "text-amber-700 dark:text-amber-400" },
  emerald: { box: "border-emerald-600/30 bg-emerald-600/8", dot: "bg-emerald-600", num: "text-emerald-700 dark:text-emerald-400" },
  red: { box: "border-destructive/30 bg-destructive/8", dot: "bg-destructive", num: "text-destructive" },
  gold: { box: "border-gold/50 bg-gold/10", dot: "bg-gold", num: "" },
} as const;
export type StatTone = keyof typeof TONES;

export function Stat({ label, value, hint, accent, tone }: { label: string; value: React.ReactNode; hint?: string; accent?: boolean; tone?: StatTone }) {
  const s = TONES[tone ?? "gold"];
  const colored = tone || accent;
  return (
    <div className={cn("rounded-xl border bg-card p-4", colored && s.box)}>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        {colored && <span aria-hidden className={cn("size-2 rounded-full", s.dot)} />}
        {label}
      </p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", colored && s.num)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
