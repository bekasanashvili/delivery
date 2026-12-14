import { getT } from "@/lib/i18n/server";
import { getZoneOptions } from "@/lib/zones";
import { NativeSelect } from "@/components/field";

export async function ZoneSelectServer({ name, id, defaultValue }: { name: string; id?: string; defaultValue?: string }) {
  const { t, lang } = await getT();
  const zones = await getZoneOptions();
  const label = (z: { name_ka: string; name_en: string }) => (lang === "ka" ? z.name_ka : z.name_en);
  return (
    <NativeSelect name={name} id={id ?? name} defaultValue={defaultValue ?? ""} required>
      <option value="">{t.form.chooseZone}</option>
      <optgroup label={t.form.tbilisiGroup}>
        {zones.filter((z) => z.type === "tbilisi").map((z) => <option key={z.id} value={z.id}>{label(z)}</option>)}
      </optgroup>
      <optgroup label={t.form.regionGroup}>
        {zones.filter((z) => z.type === "region").map((z) => <option key={z.id} value={z.id}>{label(z)}</option>)}
      </optgroup>
    </NativeSelect>
  );
}
