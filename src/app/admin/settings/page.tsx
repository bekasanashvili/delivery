import { dbConnect } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/parcels";
import { updateSettingsAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Settings" };

export default async function AdminSettings() {
  await requireRole("admin");
  const { t } = await getT();
  await dbConnect();
  const s = await getSettings();
  return (
    <Card className="max-w-xl">
      <CardContent>
        <ActionForm action={updateSettingsAction} reset={false} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.admin.tbilisiTariff} htmlFor="tbilisiTariff"><Input id="tbilisiTariff" name="tbilisiTariff" type="number" step="0.01" min="0" defaultValue={s.tbilisiTariff} required /></Field>
            <Field label={t.admin.regionTariff} htmlFor="regionTariff"><Input id="regionTariff" name="regionTariff" type="number" step="0.01" min="0" defaultValue={s.regionTariff} required /></Field>
          </div>
          <Field label={t.admin.hubAddress} htmlFor="hubAddress"><Input id="hubAddress" name="hubAddress" defaultValue={s.hubAddress} /></Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="tbilisiViaHub" defaultChecked={s.tbilisiViaHub} className="accent-[var(--primary)]" /> {t.admin.tbilisiViaHub}
          </label>
          <Button type="submit" className="justify-self-start">{t.common.save}</Button>
        </ActionForm>
      </CardContent>
    </Card>
  );
}
