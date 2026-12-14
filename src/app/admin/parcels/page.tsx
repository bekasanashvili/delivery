import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { toRows } from "@/lib/parcel-rows";
import { courierOptions } from "@/lib/admin-data";
import { requireRole } from "@/lib/auth";
import { STATUSES } from "@/lib/constants";
import { AdminParcelTable } from "@/components/admin-parcel-table";
import { NativeSelect } from "@/components/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Parcels" };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function AdminParcels({ searchParams }: PageProps<"/admin/parcels">) {
  await requireRole("admin");
  const { t, lang } = await getT();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" && (STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  await dbConnect();
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (q) {
    const re = new RegExp(escapeRe(q), "i");
    filter.$or = [
      { trackingNumber: q },
      { "recipient.phone": re }, { "sender.phone": re },
      { "recipient.firstName": re }, { "recipient.lastName": re },
      { "sender.firstName": re }, { "sender.lastName": re }, { shopName: re },
    ];
  }
  const [parcels, couriers] = await Promise.all([db.parcels().find(filter, { sort: { createdAt: -1 }, limit: 200 }), courierOptions()]);
  const rows = await toRows(parcels, lang);
  return (
    <div className="grid gap-4">
      <form className="flex flex-wrap gap-2">
        <Input name="q" defaultValue={q} placeholder={t.admin.search} className="max-w-xs bg-card" />
        <NativeSelect name="status" defaultValue={status} className="w-auto">
          <option value="">{t.admin.allStatuses}</option>
          {STATUSES.map((st) => <option key={st} value={st}>{t.status[st]}</option>)}
        </NativeSelect>
        <Button type="submit" variant="outline">{t.admin.filter}</Button>
      </form>
      <AdminParcelTable rows={rows} couriers={couriers} />
    </div>
  );
}
