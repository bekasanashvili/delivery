import { Check, CircleDot, TriangleAlert, X } from "lucide-react";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { fmtDate, gel } from "@/lib/format";
import { zoneName } from "@/lib/zones";
import type { Status } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { TrackSearch } from "@/components/track-search";

export const metadata = { title: "Tracking" };

// The four milestones the public sees, mapped from internal statuses.
const STEPS: { key: Status; covers: Status[] }[] = [
  { key: "CREATED", covers: ["CREATED", "PICKUP_ASSIGNED"] },
  { key: "PICKED_UP", covers: ["PICKED_UP", "AT_HUB"] },
  { key: "OUT_FOR_DELIVERY", covers: ["OUT_FOR_DELIVERY", "FAILED"] },
  { key: "DELIVERED", covers: ["DELIVERED"] },
];

export default async function TrackPage({ params, searchParams }: PageProps<"/track/[number]">) {
  const { number } = await params;
  const sp = await searchParams;
  const { t, lang } = await getT();
  await dbConnect();
  const parcel = /^\d{6,12}$/.test(number) ? await db.parcels().findOne({ trackingNumber: number }) : null;

  if (!parcel) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <TrackSearch size="lg" defaultValue={number} />
        <p className="mt-6 text-muted-foreground">{t.track.notFound}</p>
      </div>
    );
  }

  const zones = await db.zones().find({ _id: { $in: [parcel.sender.zoneId, parcel.recipient.zoneId] } });
  const from = zones.find((z) => String(z._id) === String(parcel.sender.zoneId));
  const to = zones.find((z) => String(z._id) === String(parcel.recipient.zoneId));
  const status = parcel.status as Status;
  const currentStep = STEPS.findIndex((s) => s.covers.includes(status));
  const history = [...parcel.statusHistory].reverse();
  const failed = status === "FAILED";
  const failReason = failed ? history.find((h) => h.status === "FAILED")?.note : undefined;

  return (
    <div className="mx-auto grid max-w-2xl gap-6 px-4 py-10">
      {sp.created === "1" && (
        <div className="rounded-xl border border-gold/40 bg-gold/10 p-4">
          <p className="text-sm">{t.track.created}</p>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-wider">{parcel.trackingNumber}</p>
        </div>
      )}
      <TrackSearch defaultValue={parcel.trackingNumber} />
      <Card>
        <CardContent className="grid gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t.track.number}</p>
              <p className="font-mono text-xl font-semibold">{parcel.trackingNumber}</p>
            </div>
            <StatusBadge status={status} />
          </div>

          {currentStep >= 0 && (
            <ol className="grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => {
                const done = i < currentStep || status === "DELIVERED";
                const active = i === currentStep && status !== "DELIVERED";
                const broken = active && failed;
                return (
                  <li key={s.key} className="grid min-w-0 content-start justify-items-center gap-2 text-center" aria-current={active ? "step" : undefined}>
                    <span className={`grid size-9 place-items-center rounded-full ${broken ? "bg-destructive text-white" : done ? "bg-primary text-primary-foreground" : active ? "border-2 border-primary text-primary" : "bg-muted text-muted-foreground"}`}>
                      {broken ? <X className="size-4" /> : done ? <Check className="size-4" /> : <CircleDot className="size-4" />}
                    </span>
                    <span className={`text-xs leading-tight [overflow-wrap:anywhere] sm:text-sm ${broken ? "font-medium text-destructive" : active || done ? "font-medium" : "text-muted-foreground"}`}>
                      {broken ? t.status.FAILED : t.track.steps[i]}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {failed && (
            <div role="status" className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div className="grid gap-1">
                <p className="font-medium">{t.track.failedTitle}</p>
                {failReason && <p>{t.track.failedReason}: {failReason}</p>}
                <p className="text-muted-foreground">{t.track.failedNext}</p>
              </div>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div><dt className="text-muted-foreground">{t.track.from}</dt><dd>{zoneName(from, lang)}</dd></div>
            <div><dt className="text-muted-foreground">{t.track.to}</dt><dd>{zoneName(to, lang)}</dd></div>
            {parcel.recipientPays > 0 && status !== "DELIVERED" && (
              <div><dt className="text-muted-foreground">{t.track.toPay}</dt><dd className="font-semibold">{gel(parcel.recipientPays)}</dd></div>
            )}
          </dl>

          <div>
            <h2 className="mb-3 text-lg font-semibold">{t.track.history}</h2>
            <ol className="grid gap-3 border-l pl-4">
              {history.map((h, i) => (
                <li key={i} className="relative text-sm">
                  <span className={`absolute -left-[21px] top-1.5 size-2.5 rounded-full ${h.status === "FAILED" ? "bg-destructive" : "bg-primary"}`} />
                  <p className="font-medium">{t.status[h.status as Status]}</p>
                  {h.status === "FAILED" && h.note && <p className="text-muted-foreground">{h.note}</p>}
                  <p className="text-xs text-muted-foreground">{fmtDate(h.at, lang)}</p>
                </li>
              ))}
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
