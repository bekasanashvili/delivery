import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { toRows } from "@/lib/parcel-rows";
import { STATUSES } from "@/lib/constants";
import { SenderParcelTable } from "@/components/sender-parcel-table";
import { NativeSelect } from "@/components/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Company parcels" };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function CompanyParcels({ searchParams }: PageProps<"/company/parcels">) {
  const s = await requireRole("company");
  const { t, lang } = await getT();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" && (STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  await dbConnect();
  const filter: Record<string, unknown> = { companyId: s.companyId };
  if (status) filter.status = status;
  if (q) {
    const re = new RegExp(escapeRe(q), "i");
    filter.$or = [{ trackingNumber: q }, { "recipient.phone": re }, { "recipient.firstName": re }, { "recipient.lastName": re }];
  }
  const rows = await toRows(await db.parcels().find(filter, { sort: { createdAt: -1 }, limit: 200 }), lang);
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
      <SenderParcelTable rows={rows} />
    </div>
  );
}
