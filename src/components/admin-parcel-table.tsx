import Link from "next/link";
import { assignCourierAction, retryParcelAction, returnParcelAction } from "@/app/actions/admin";
import { getT } from "@/lib/i18n/server";
import { fmtDate, gel } from "@/lib/format";
import type { ParcelRow } from "@/lib/parcel-rows";
import { FINAL_STATUSES } from "@/lib/constants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/field";
import { StatusBadge } from "@/components/status-badge";

type Courier = { id: string; name: string; active: boolean };

function AssignForm({ row, kind, couriers, value, label, unassigned, assign }: { row: ParcelRow; kind: "pickup" | "delivery"; couriers: Courier[]; value?: string; label: string; unassigned: string; assign: string }) {
  return (
    <form action={assignCourierAction} className="flex items-center gap-1">
      <input type="hidden" name="id" value={row.id} />
      <input type="hidden" name="kind" value={kind} />
      <NativeSelect name="courierId" defaultValue={value ?? ""} aria-label={label} className="h-8 min-w-32 text-xs">
        <option value="">{unassigned}</option>
        {couriers.filter((c) => c.active || c.id === value).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </NativeSelect>
      <Button type="submit" size="sm" variant="outline" className="h-8">{assign}</Button>
    </form>
  );
}

export async function AdminParcelTable({ rows, couriers }: { rows: ParcelRow[]; couriers: Courier[] }) {
  const { t, lang } = await getT();
  if (!rows.length) return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">{t.dash.empty}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t.admin.parcel}</TableHead>
            <TableHead>{t.form.sender}</TableHead>
            <TableHead>{t.form.recipient}</TableHead>
            <TableHead>{t.dash.status}</TableHead>
            <TableHead className="text-right">{t.dash.amount}</TableHead>
            <TableHead>{t.admin.pickupCourier}</TableHead>
            <TableHead>{t.admin.deliveryCourier}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => {
            const final = FINAL_STATUSES.includes(r.status);
            const common = { row: r, couriers, unassigned: t.admin.unassignedOpt, assign: t.admin.assign };
            return (
              <TableRow key={r.id} className="align-top">
                <TableCell>
                  <Link className="font-mono text-primary hover:underline" href={`/track/${r.trackingNumber}`}>{r.trackingNumber}</Link>
                  <div className="text-xs text-muted-foreground">{fmtDate(r.createdAt, lang)}</div>
                  <div className="text-xs text-muted-foreground">{r.viaHub ? t.admin.viaHub : t.admin.direct}</div>
                </TableCell>
                <TableCell>
                  <div>{r.shopName || r.senderName}</div>
                  <div className="text-xs text-muted-foreground">{r.fromZone}</div>
                </TableCell>
                <TableCell>
                  <div>{r.recipientName}</div>
                  <div className="text-xs text-muted-foreground">{r.toZone} · {r.recipientPhone}</div>
                </TableCell>
                <TableCell>
                  <StatusBadge status={r.status} />
                  {r.failReason && r.status === "FAILED" && <div className="mt-1 max-w-48 text-xs text-muted-foreground">{r.failReason}</div>}
                </TableCell>
                <TableCell className="text-right tabular-nums">{gel(r.recipientPays)}</TableCell>
                <TableCell>
                  {final ? <span className="text-xs text-muted-foreground">{couriers.find((c) => c.id === r.pickupCourierId)?.name ?? "—"}</span>
                    : <AssignForm {...common} kind="pickup" value={r.pickupCourierId} label={t.admin.pickupCourier} />}
                </TableCell>
                <TableCell>
                  {!r.viaHub ? <span className="text-xs text-muted-foreground">= {t.admin.pickupCourier}</span>
                    : final ? <span className="text-xs text-muted-foreground">{couriers.find((c) => c.id === r.deliveryCourierId)?.name ?? "—"}</span>
                    : <AssignForm {...common} kind="delivery" value={r.deliveryCourierId} label={t.admin.deliveryCourier} />}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    {r.status === "FAILED" && (
                      <form action={retryParcelAction}><input type="hidden" name="id" value={r.id} /><Button size="sm" type="submit">{t.admin.retry}</Button></form>
                    )}
                    {["FAILED", "AT_HUB", "PICKED_UP"].includes(r.status) && (
                      <form action={returnParcelAction}><input type="hidden" name="id" value={r.id} /><Button size="sm" variant="ghost" type="submit">{t.admin.markReturned}</Button></form>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
