import Link from "next/link";
import { cancelParcelAction } from "@/app/actions/parcels";
import { getT } from "@/lib/i18n/server";
import { fmtDate, gel } from "@/lib/format";
import type { ParcelRow } from "@/lib/parcel-rows";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";

/** Parcel list for senders (individuals and companies). */
export async function SenderParcelTable({ rows }: { rows: ParcelRow[] }) {
  const { t, lang } = await getT();
  if (!rows.length) return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">{t.dash.empty}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t.dash.tracking}</TableHead>
            <TableHead>{t.dash.date}</TableHead>
            <TableHead>{t.dash.recipient}</TableHead>
            <TableHead>{t.dash.status}</TableHead>
            <TableHead className="text-right">{t.dash.amount}</TableHead>
            <TableHead className="text-right">{t.form.senderReceives}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell><Link className="font-mono text-primary hover:underline" href={`/track/${r.trackingNumber}`}>{r.trackingNumber}</Link></TableCell>
              <TableCell className="text-muted-foreground">{fmtDate(r.createdAt, lang)}</TableCell>
              <TableCell>
                <div>{r.recipientName}</div>
                <div className="text-xs text-muted-foreground">{r.toZone} · {r.recipientPhone}</div>
              </TableCell>
              <TableCell>
                <StatusBadge status={r.status} />
                {r.status === "FAILED" && r.failReason && <div className="mt-1 max-w-48 text-xs text-muted-foreground">{r.failReason}</div>}
              </TableCell>
              <TableCell className="text-right tabular-nums">{gel(r.recipientPays)}</TableCell>
              <TableCell className="text-right tabular-nums">{gel(r.senderReceives)}</TableCell>
              <TableCell className="text-right">
                {(r.status === "CREATED" || r.status === "PICKUP_ASSIGNED") && (
                  <form action={cancelParcelAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <Button variant="ghost" size="sm" type="submit">{t.dash.cancel}</Button>
                  </form>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
