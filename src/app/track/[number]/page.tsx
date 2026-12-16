import { TriangleAlert } from "lucide-react";
import { STAGE, stagePath } from "@/lib/stages";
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
  const history = [...parcel.statusHistory].reverse();
  const failed = status === "FAILED";
  const { path, current } = stagePath(status, parcel.viaHub, parcel.statusHistory.map((h) => h.status as Status));
  const finished = status === "DELIVERED" || status === "RETURNED" || status === "CANCELLED";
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

          <ol className="grid" style={{ gridTemplateColumns: `repeat(${path.length}, minmax(0, 1fr))` }}>
            {path.map((key, i) => {
              const st = STAGE[key];
              const reached = i <= current;
              const isCurrent = i === current && !finished;
              return (
                <li key={key} className="relative grid min-w-0 content-start justify-items-center gap-1.5 px-0.5 text-center" aria-current={i === current ? "step" : undefined}>
                  {i > 0 && (
                    <span aria-hidden className={`absolute top-[17px] right-[calc(50%+24px)] h-0.5 w-[calc(100%-48px)] rounded-full ${reached ? STAGE[path[i - 1]].line : "bg-border"}`} />
                  )}
                  <span className={`relative grid size-9 place-items-center rounded-full ${reached ? st.fill : "bg-muted text-muted-foreground"} ${isCurrent ? `ring-4 ${st.ring}` : ""}`}>
                    <st.icon className="size-[18px]" />
                  </span>
                  <span className={`text-[11px] leading-tight [overflow-wrap:anywhere] sm:text-xs ${reached ? `font-medium ${st.text}` : "text-muted-foreground"}`}>
                    {t.track.stage[key]}
                  </span>
                </li>
              );
            })}
          </ol>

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
            {parcel.recipientPays > 0 && !finished && (
              <div><dt className="text-muted-foreground">{t.track.toPay}</dt><dd className="font-semibold">{gel(parcel.recipientPays)}</dd></div>
            )}
          </dl>

          <div>
            <h2 className="mb-3 text-lg font-semibold">{t.track.history}</h2>
            <ol className="grid gap-3 border-l pl-4">
              {history.map((h, i) => (
                <li key={i} className="relative text-sm">
                  <span className={`absolute -left-[21px] top-1.5 size-2.5 rounded-full ${STAGE[h.status as Status]?.line ?? "bg-muted-foreground"}`} />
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
