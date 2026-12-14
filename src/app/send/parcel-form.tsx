"use client";
import { useActionState, useMemo, useState } from "react";
import { createParcelAction } from "@/app/actions/parcels";
import { useT } from "@/lib/i18n/client";
import { calculatePrice, type Tariffs } from "@/lib/pricing";
import { gel } from "@/lib/format";
import type { FeePayer, NotifyChannel, PaymentType } from "@/lib/constants";
import type { ZoneOption } from "@/lib/zones";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Field, NativeSelect } from "@/components/field";
import { cn } from "@/lib/utils";

export type SenderDefaults = { firstName: string; lastName: string; phone: string; email?: string };
type SavedAddress = { id: string; label: string; address: string; zoneId: string; phone?: string };

function ZoneSelect({ name, zones, value, onChange }: { name: string; zones: ZoneOption[]; value: string; onChange: (v: string) => void }) {
  const { t, lang } = useT();
  const label = (z: ZoneOption) => (lang === "ka" ? z.name_ka : z.name_en);
  return (
    <NativeSelect id={name} name={name} required value={value} onChange={(e) => onChange(e.target.value)}>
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

function Choice<T extends string>({ name, value, onChange, options }: { name: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            "flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm transition",
            value === o.value ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted",
          )}
        >
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="accent-[var(--primary)]" />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function ParcelForm({
  zones,
  tariffs,
  defaults,
  savedAddresses,
  shopName,
  isCompany,
}: {
  zones: ZoneOption[];
  tariffs: Tariffs;
  defaults?: SenderDefaults;
  savedAddresses: SavedAddress[];
  shopName?: string;
  isCompany: boolean;
}) {
  const { t } = useT();
  const [state, action, pending] = useActionState(createParcelAction, undefined);

  const first = savedAddresses[0];
  const [senderAddress, setSenderAddress] = useState(first?.address ?? "");
  const [senderZone, setSenderZone] = useState(first?.zoneId ?? "");
  const [senderPhone, setSenderPhone] = useState(first?.phone || defaults?.phone || "");
  const [recipientZone, setRecipientZone] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentType>("cod");
  const [codAmount, setCodAmount] = useState("");
  const [feePayer, setFeePayer] = useState<FeePayer>("sender");
  const [notify, setNotify] = useState<NotifyChannel>("none");

  const destType = zones.find((z) => z.id === recipientZone)?.type;
  const price = useMemo(
    () =>
      destType
        ? calculatePrice({ destinationType: destType, paymentType, codAmount: Number(codAmount) || 0, feePayer }, tariffs)
        : null,
    [destType, paymentType, codAmount, feePayer, tariffs],
  );

  function pickSaved(id: string) {
    const a = savedAddresses.find((x) => x.id === id);
    if (!a) return;
    setSenderAddress(a.address);
    setSenderZone(a.zoneId);
    if (a.phone) setSenderPhone(a.phone);
  }

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="grid gap-6">
        <Card>
          <CardHeader><CardTitle>{t.form.sender}</CardTitle></CardHeader>
          <CardContent className="grid gap-4">
            {savedAddresses.length > 0 && (
              <Field label={t.form.savedAddress} htmlFor="$saved">
                <NativeSelect id="$saved" name="$saved" defaultValue={first?.id} onChange={(e) => pickSaved(e.target.value)}>
                  {savedAddresses.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                </NativeSelect>
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t.auth.firstName} htmlFor="sender.firstName"><Input id="sender.firstName" name="sender.firstName" defaultValue={defaults?.firstName} required /></Field>
              <Field label={t.auth.lastName} htmlFor="sender.lastName"><Input id="sender.lastName" name="sender.lastName" defaultValue={defaults?.lastName} required /></Field>
              <Field label={t.auth.phone} htmlFor="sender.phone"><Input id="sender.phone" name="sender.phone" type="tel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} required /></Field>
              <Field label={t.form.email} htmlFor="sender.email"><Input id="sender.email" name="sender.email" type="email" defaultValue={defaults?.email} /></Field>
              <Field label={t.form.zone} htmlFor="sender.zoneId"><ZoneSelect name="sender.zoneId" zones={zones} value={senderZone} onChange={setSenderZone} /></Field>
              <Field label={t.form.address} htmlFor="sender.address"><Input id="sender.address" name="sender.address" value={senderAddress} onChange={(e) => setSenderAddress(e.target.value)} required /></Field>
            </div>
            <Field label={t.form.shopName} htmlFor="shopName" hint={t.form.shopHint}>
              <Input id="shopName" name="shopName" defaultValue={shopName} placeholder={isCompany ? shopName : "facebook.com/…"} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t.form.recipient}</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.firstName} htmlFor="recipient.firstName"><Input id="recipient.firstName" name="recipient.firstName" required /></Field>
            <Field label={t.auth.lastName} htmlFor="recipient.lastName"><Input id="recipient.lastName" name="recipient.lastName" required /></Field>
            <Field label={t.auth.phone} htmlFor="recipient.phone"><Input id="recipient.phone" name="recipient.phone" type="tel" required /></Field>
            <Field label={t.form.zone} htmlFor="recipient.zoneId"><ZoneSelect name="recipient.zoneId" zones={zones} value={recipientZone} onChange={setRecipientZone} /></Field>
            <Field label={t.form.address} htmlFor="recipient.address" className="sm:col-span-2"><Input id="recipient.address" name="recipient.address" required /></Field>
            <Field label={t.form.description} htmlFor="description" className="sm:col-span-2"><Textarea id="description" name="description" rows={2} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t.form.payment}</CardTitle></CardHeader>
          <CardContent className="grid gap-5">
            <Choice name="paymentType" value={paymentType} onChange={setPaymentType} options={[
              { value: "cod", label: t.form.cod },
              { value: "prepaid", label: t.form.prepaid },
            ]} />
            {paymentType === "cod" && (
              <Field label={t.form.codAmount} htmlFor="codAmount" className="max-w-xs">
                <Input id="codAmount" name="codAmount" type="number" inputMode="decimal" min="0.01" step="0.01" value={codAmount} onChange={(e) => setCodAmount(e.target.value)} required />
              </Field>
            )}
            <div className="grid gap-2">
              <p className="text-sm font-medium">{t.form.feePayer}</p>
              <Choice name="feePayer" value={feePayer} onChange={setFeePayer} options={[
                { value: "sender", label: t.form.feeSender },
                { value: "recipient", label: t.form.feeRecipient },
              ]} />
            </div>
            <Field label={t.form.notify} htmlFor="notify" hint={t.form.notifySoon} className="max-w-xs">
              <NativeSelect id="notify" name="notify" value={notify} onChange={(e) => setNotify(e.target.value as NotifyChannel)}>
                <option value="none">{t.form.notifyNone}</option>
                <option value="sms">{t.form.notifySms}</option>
                <option value="email">{t.form.notifyEmail}</option>
              </NativeSelect>
            </Field>
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="lg:sticky lg:top-20">
          <CardHeader><CardTitle>{t.form.summary}</CardTitle></CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <Row label={t.form.tariff} value={price ? gel(price.tariff) : "—"} />
            <Separator />
            <Row label={t.form.recipientPays} value={price ? gel(price.recipientPays) : "—"} strong />
            {price && price.senderReceives < 0 ? (
              <Row label={t.form.senderOwes} value={gel(-price.senderReceives)} strong />
            ) : (
              <Row label={t.form.senderReceives} value={price ? gel(price.senderReceives) : "—"} strong accent />
            )}
            <p className="text-xs text-muted-foreground">
              {t.home.tbilisi}: {gel(tariffs.tbilisiTariff)} · {t.home.region}: {gel(tariffs.regionTariff)}
            </p>
            {state?.error && <p className="text-sm text-destructive">{t.form.required}</p>}
            <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">{t.form.submit}</Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}

function Row({ label, value, strong, accent }: { label: string; value: string; strong?: boolean; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("tabular-nums", strong && "text-base font-semibold", accent && "text-primary")}>{value}</span>
    </div>
  );
}
