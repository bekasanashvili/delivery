import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { balanceFor } from "@/lib/parcels";
import { daysAgo, gel, startOfTodayTbilisi } from "@/lib/format";
import { ACTIVE_STATUSES } from "@/lib/constants";
import { Stat } from "@/components/stat";
import { LedgerList } from "@/components/ledger-list";

export const metadata = { title: "Company" };

export default async function CompanyOverview() {
  const s = await requireRole("company");
  const { t } = await getT();
  await dbConnect();
  const companyId = s.companyId;
  const key = `company:${s.companyId}`;
  const since30 = daysAgo(30);
  const since14 = new Date(startOfTodayTbilisi().getTime() - 13 * 86400_000);

  const [today, inProgress, delivered, failed, cod, balance, perDay, ledger] = await Promise.all([
    db.parcels().countDocuments({ companyId, createdAt: { $gte: startOfTodayTbilisi() } }),
    db.parcels().countDocuments({ companyId, status: { $in: ACTIVE_STATUSES } }),
    db.parcels().countDocuments({ companyId, status: "DELIVERED", deliveredAt: { $gte: since30 } }),
    db.parcels().countDocuments({ companyId, status: { $in: ["FAILED", "RETURNED"] }, updatedAt: { $gte: since30 } }),
    db.parcels().aggregate<{ total: number }>([
      { $match: { companyId, status: "DELIVERED", deliveredAt: { $gte: since30 } } },
      { $group: { _id: null, total: { $sum: "$codAmount" } } },
    ]),
    balanceFor(key),
    db.parcels().aggregate<{ _id: string; n: number }>([
      { $match: { companyId, createdAt: { $gte: since14 } } },
      { $group: { _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "Asia/Tbilisi" } }, n: { $sum: 1 } } },
    ]),
    db.ledger().find({ accountKey: key }, { sort: { createdAt: -1 }, limit: 15 }),
  ]);

  const counts = new Map(perDay.map((d) => [d._id, d.n]));
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since14.getTime() + i * 86400_000 + 4 * 3600_000);
    const k = d.toISOString().slice(0, 10);
    return { k, label: k.slice(8), n: counts.get(k) ?? 0 };
  });
  const max = Math.max(1, ...days.map((d) => d.n));

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Stat label={t.dash.balance} value={gel(balance)} accent />
        <Stat label={t.company.today} value={today} tone="sky" />
        <Stat label={t.company.inProgress} value={inProgress} tone="violet" />
        <Stat label={t.company.delivered30} value={delivered} tone="emerald" />
        <Stat label={t.company.failed30} value={failed} tone="red" />
        <Stat label={t.company.cod30} value={gel(cod[0]?.total ?? 0)} />
      </div>
      <section className="rounded-xl border bg-card p-4">
        <h2 className="mb-4 text-lg font-semibold">{t.company.perDay}</h2>
        <div className="flex h-40 items-end gap-1.5" role="img" aria-label={t.company.perDay}>
          {days.map((d) => (
            <div key={d.k} className="flex flex-1 flex-col items-center gap-1" title={`${d.k}: ${d.n}`}>
              <span className="text-[10px] tabular-nums text-muted-foreground">{d.n || ""}</span>
              <div className="w-full rounded-t bg-primary/80" style={{ height: `${(d.n / max) * 100}%`, minHeight: d.n ? 4 : 1 }} />
              <span className="text-[10px] text-muted-foreground">{d.label}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="grid max-w-xl gap-3">
        <h2 className="font-semibold">{t.dash.ledger}</h2>
        <p className="text-xs text-muted-foreground">{t.dash.balanceNote}</p>
        <LedgerList entries={ledger} />
      </section>
    </div>
  );
}
