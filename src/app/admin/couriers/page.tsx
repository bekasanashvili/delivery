import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { Parcel } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { requireRole } from "@/lib/auth";
import { courierOptions } from "@/lib/admin-data";
import { getZoneOptions, type ZoneOption } from "@/lib/zones";
import { ACTIVE_STATUSES } from "@/lib/constants";
import { addCourierAction, updateCourierAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Couriers" };

function ZoneChecks({ zones, selected, lang, tbilisi, regions }: { zones: ZoneOption[]; selected: string[]; lang: "ka" | "en"; tbilisi: string; regions: string }) {
  return (
    <div className="grid gap-2">
      {(["tbilisi", "region"] as const).map((type) => (
        <fieldset key={type} className="grid gap-1">
          <legend className="mb-1 text-xs font-medium text-muted-foreground">{type === "tbilisi" ? tbilisi : regions}</legend>
          <div className="flex flex-wrap gap-1.5">
            {zones.filter((z) => z.type === type).map((z) => (
              <label key={z.id} className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <input type="checkbox" name="zoneIds" value={z.id} defaultChecked={selected.includes(z.id)} className="accent-[var(--primary)]" />
                {lang === "ka" ? z.name_ka : z.name_en}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export default async function AdminCouriers() {
  await requireRole("admin");
  const { t, lang } = await getT();
  await dbConnect();
  const [couriers, zones] = await Promise.all([courierOptions(), getZoneOptions()]);
  const loads = await Parcel.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { status: { $in: ACTIVE_STATUSES } } },
    { $project: { c: { $setUnion: [["$pickupCourierId"], ["$deliveryCourierId"]] } } },
    { $unwind: "$c" },
    { $group: { _id: "$c", n: { $sum: 1 } } },
  ]);
  const load = new Map(loads.map((l) => [String(l._id), l.n]));
  const zl = { zones, lang, tbilisi: t.form.tbilisiGroup, regions: t.form.regionGroup };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="grid content-start gap-4">
        {couriers.map((c) => (
          <Card key={c.id} size="sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2">
                <span>{c.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{t.admin.openParcels}: {load.get(c.id) ?? 0}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={updateCourierAction} reset={false} className="grid gap-3">
                <input type="hidden" name="id" value={c.id} />
                <ZoneChecks {...zl} selected={c.zoneIds} />
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="active" defaultChecked={c.active} className="accent-[var(--primary)]" /> {t.admin.activeToggle}
                  </label>
                  <Button type="submit" size="sm" variant="outline">{t.common.save}</Button>
                </div>
              </ActionForm>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader><CardTitle>{t.admin.addCourier}</CardTitle></CardHeader>
        <CardContent>
          <ActionForm action={addCourierAction} className="grid gap-3">
            <Input name="firstName" placeholder={t.auth.firstName} required />
            <Input name="lastName" placeholder={t.auth.lastName} required />
            <Input name="email" type="email" placeholder={t.auth.email} required />
            <Input name="phone" type="tel" placeholder={t.auth.phone} required />
            <Input name="password" type="password" placeholder={`${t.auth.password} (${t.auth.passwordHint})`} minLength={8} required />
            <ZoneChecks {...zl} selected={[]} />
            <Button type="submit">{t.admin.addCourier}</Button>
          </ActionForm>
        </CardContent>
      </Card>
    </div>
  );
}
