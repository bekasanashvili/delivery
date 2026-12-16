import Link from "next/link";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { toRows } from "@/lib/parcel-rows";
import { courierCashToday, courierOptions } from "@/lib/admin-data";
import { gel, startOfTodayTbilisi } from "@/lib/format";
import { ACTIVE_STATUSES } from "@/lib/constants";
import { Stat } from "@/components/stat";
import { AdminParcelTable } from "@/components/admin-parcel-table";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "Admin" };

// Parcels that need a human: nobody to pick up, nobody to deliver from the hub, or failed.
// (`deliveryCourierId: null` also matches a missing field.)
const NEEDS_ATTENTION = {
  $or: [{ status: "CREATED" as const }, { status: "AT_HUB" as const, deliveryCourierId: null }, { status: "FAILED" as const }],
};

export default async function AdminOverview() {
  await requireRole("admin");
  const { t, lang } = await getT();
  await dbConnect();
  const [active, unassigned, failed, deliveredToday, attention, couriers, cash] = await Promise.all([
    db.parcels().countDocuments({ status: { $in: ACTIVE_STATUSES } }),
    db.parcels().countDocuments({ status: "CREATED" }),
    db.parcels().countDocuments({ status: "FAILED" }),
    db.parcels().countDocuments({ status: "DELIVERED", deliveredAt: { $gte: startOfTodayTbilisi() } }),
    db.parcels().find(NEEDS_ATTENTION, { sort: { createdAt: 1 }, limit: 50 }),
    courierOptions(),
    courierCashToday(),
  ]);
  const rows = await toRows(attention, lang);
  const name = (id: string) => couriers.find((c) => c.id === String(id))?.name ?? "—";

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={t.admin.active} value={active} tone="violet" />
        <Stat label={t.admin.unassigned} value={unassigned} tone="amber" />
        <Stat label={t.admin.failed} value={failed} tone="red" />
        <Stat label={t.admin.deliveredToday} value={deliveredToday} tone="emerald" />
      </div>
      <section className="grid gap-3">
        <h2 className="font-semibold">{t.admin.unassigned} / {t.admin.failed}</h2>
        <AdminParcelTable rows={rows} couriers={couriers} />
      </section>
      <section className="grid max-w-2xl gap-3">
        <h2 className="font-semibold">{t.admin.courierCash}</h2>
        {cash.length === 0 ? <p className="text-sm text-muted-foreground">—</p> : (
          <ul className="divide-y rounded-xl border bg-card text-sm">
            {cash.map((c) => (
              <li key={String(c._id)} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <Link href="/admin/couriers" className="font-medium hover:underline">{name(c._id)}</Link>
                <span className="tabular-nums text-muted-foreground">
                  {t.courier.cash} <b className="text-foreground">{gel(c.cash)}</b> · {t.courier.card} {gel(c.card)} · {t.courier.offline} {gel(c.offline)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
