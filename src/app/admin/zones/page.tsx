import { dbConnect } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { requireRole } from "@/lib/auth";
import { getZoneOptions } from "@/lib/zones";
import { Zone } from "@/lib/models";
import { addZoneAction, toggleZoneAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { NativeSelect } from "@/components/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Zones" };

export default async function AdminZones() {
  await requireRole("admin");
  const { t } = await getT();
  await dbConnect();
  const zones = await getZoneOptions(true);
  const inactive = new Set((await Zone.find({ active: false }, { _id: 1 }).lean()).map((z) => String(z._id)));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-6 md:grid-cols-2">
        {(["tbilisi", "region"] as const).map((type) => (
          <Card key={type} size="sm">
            <CardHeader><CardTitle>{type === "tbilisi" ? t.form.tbilisiGroup : t.form.regionGroup}</CardTitle></CardHeader>
            <CardContent>
              <ul className="divide-y text-sm">
                {zones.filter((z) => z.type === type).map((z) => (
                  <li key={z.id} className="flex items-center justify-between gap-2 py-1.5">
                    <span className={inactive.has(z.id) ? "text-muted-foreground line-through" : ""}>
                      {z.name_ka} <span className="text-muted-foreground">· {z.name_en}</span>
                    </span>
                    <form action={toggleZoneAction}>
                      <input type="hidden" name="id" value={z.id} />
                      <Button size="xs" variant="ghost" type="submit">{inactive.has(z.id) ? t.admin.activeToggle : t.company.remove}</Button>
                    </form>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="h-fit">
        <CardHeader><CardTitle>{t.admin.addZone}</CardTitle></CardHeader>
        <CardContent>
          <ActionForm action={addZoneAction} className="grid gap-3">
            <Input name="name_ka" placeholder={t.admin.nameKa} required />
            <Input name="name_en" placeholder={t.admin.nameEn} required />
            <NativeSelect name="type" defaultValue="tbilisi" aria-label={t.admin.type}>
              <option value="tbilisi">{t.form.tbilisiGroup}</option>
              <option value="region">{t.form.regionGroup}</option>
            </NativeSelect>
            <Button type="submit">{t.admin.addZone}</Button>
          </ActionForm>
        </CardContent>
      </Card>
    </div>
  );
}
