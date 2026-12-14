import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Company, User, Zone } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { zoneName } from "@/lib/zones";
import {
  addAddressAction,
  addStaffAction,
  removeAddressAction,
  removeStaffAction,
  updateCompanyAction,
} from "@/app/actions/company";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { ZoneSelectServer } from "@/components/zone-select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Team" };

export default async function CompanyTeam() {
  const s = await requireRole("company");
  const { t, lang } = await getT();
  await dbConnect();
  const isOwner = s.companyRole === "owner";
  const [company, members] = await Promise.all([
    Company.findById(s.companyId).lean(),
    User.find({ companyId: s.companyId }).sort({ createdAt: 1 }).lean(),
  ]);
  if (!company) return null;
  const zones = new Map((await Zone.find({ _id: { $in: company.pickupAddresses.map((a) => a.zoneId) } }).lean()).map((z) => [String(z._id), z]));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {!isOwner && <p className="text-sm text-muted-foreground lg:col-span-2">{t.company.ownerOnly}</p>}

      <Card>
        <CardHeader><CardTitle>{t.company.staff}</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <ul className="divide-y text-sm">
            {members.map((m) => (
              <li key={String(m._id)} className="flex items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-medium">{m.firstName} {m.lastName}</p>
                  <p className="text-xs text-muted-foreground">{m.email} · {m.phone}</p>
                </div>
                {m.companyRole === "owner" ? (
                  <Badge variant="secondary">{t.company.owner}</Badge>
                ) : isOwner ? (
                  <form action={removeStaffAction}>
                    <input type="hidden" name="id" value={String(m._id)} />
                    <Button variant="ghost" size="sm" type="submit">{t.company.remove}</Button>
                  </form>
                ) : (
                  <Badge variant="outline">{t.company.staffRole}</Badge>
                )}
              </li>
            ))}
          </ul>
          {isOwner && (
            <ActionForm action={addStaffAction} className="grid gap-3 rounded-lg border p-3">
              <p className="text-sm font-medium">{t.company.addStaff}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input name="firstName" placeholder={t.auth.firstName} required />
                <Input name="lastName" placeholder={t.auth.lastName} required />
                <Input name="email" type="email" placeholder={t.auth.email} required />
                <Input name="phone" type="tel" placeholder={t.auth.phone} required />
                <Input name="password" type="password" placeholder={`${t.auth.password} (${t.auth.passwordHint})`} minLength={8} required className="sm:col-span-2" />
              </div>
              <Button type="submit" variant="outline" className="justify-self-start">{t.company.addStaff}</Button>
            </ActionForm>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t.company.addresses}</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <ul className="divide-y text-sm">
            {company.pickupAddresses.map((a) => (
              <li key={String(a._id)} className="flex items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-medium">{a.label}</p>
                  <p className="text-xs text-muted-foreground">{zoneName(zones.get(String(a.zoneId)), lang)} · {a.address}{a.phone ? ` · ${a.phone}` : ""}</p>
                </div>
                {isOwner && (
                  <form action={removeAddressAction}>
                    <input type="hidden" name="id" value={String(a._id)} />
                    <Button variant="ghost" size="sm" type="submit">{t.company.remove}</Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {isOwner && (
            <ActionForm action={addAddressAction} className="grid gap-3 rounded-lg border p-3">
              <p className="text-sm font-medium">{t.company.addAddress}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input name="label" placeholder={t.company.label} required />
                <ZoneSelectServer name="zoneId" />
                <Input name="address" placeholder={t.form.address} required />
                <Input name="phone" type="tel" placeholder={t.auth.phone} />
              </div>
              <Button type="submit" variant="outline" className="justify-self-start">{t.company.addAddress}</Button>
            </ActionForm>
          )}
        </CardContent>
      </Card>

      {isOwner && (
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{t.company.details}</CardTitle></CardHeader>
          <CardContent>
            <ActionForm action={updateCompanyAction} reset={false} className="grid gap-3 sm:grid-cols-3">
              <Field label={t.auth.companyName} htmlFor="name"><Input id="name" name="name" defaultValue={company.name} required /></Field>
              <Field label={t.auth.taxId} htmlFor="taxId"><Input id="taxId" name="taxId" defaultValue={company.taxId ?? ""} /></Field>
              <Field label={t.company.iban} htmlFor="iban"><Input id="iban" name="iban" defaultValue={company.iban ?? ""} /></Field>
              <Button type="submit" className="justify-self-start">{t.company.save}</Button>
            </ActionForm>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
