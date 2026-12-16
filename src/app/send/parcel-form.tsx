"use client";
import { useActionState, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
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
  const [step, setStep] = useState(0);
  const sections = useRef<(HTMLFieldSetElement | null)[]>([]);
  const stepLabels = [t.form.sender, t.form.recipient, t.form.payment];
  const last = stepLabels.length - 1;

  // Hidden steps stay in the DOM so every field still posts; validate one step at a time.
  function stepValid(i: number) {
    const fs = sections.current[i];
    if (!fs) return true;
    for (const el of Array.from(fs.elements) as HTMLInputElement[]) {
      if (el.willValidate && !el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    return true;
  }
  function goTo(i: number) {
    for (let s = step; s < i; s++) if (!stepValid(s)) return setStep(s);
    setStep(i);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const optional = t.common.optional;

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
    <form
      action={action}
      // Native validation would block on required fields in hidden steps; goTo() checks each step instead.
      noValidate={step < last}
      onSubmit={(e) => {
        if (step < last) {
          e.preventDefault();
          goTo(step + 1);
        }
      }}
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
    >
      <div className="grid content-start gap-6">
        <ol className="grid grid-cols-3 gap-2">
          {stepLabels.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-2 border-t-2 pt-2 text-left text-sm transition",
                  i === step ? "border-primary font-medium" : i < step ? "border-primary/50 text-foreground" : "border-border text-muted-foreground",
                )}
              >
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs tabular-nums", i < step ? "bg-primary text-primary-foreground" : i === step ? "ring-2 ring-primary" : "bg-muted")}>
                  {i < step ? <Check className="size-3.5" /> : i + 1}
                </span>
                <span className="truncate">{label}</span>
              </button>
            </li>
          ))}
        </ol>

        <fieldset ref={(el) => { sections.current[0] = el; }} hidden={step !== 0}>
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
              <Field label={t.form.email} htmlFor="sender.email" optional={optional}><Input id="sender.email" name="sender.email" type="email" defaultValue={defaults?.email} /></Field>
              <Field label={t.form.zone} htmlFor="sender.zoneId"><ZoneSelect name="sender.zoneId" zones={zones} value={senderZone} onChange={setSenderZone} /></Field>
              <Field label={t.form.address} htmlFor="sender.address"><Input id="sender.address" name="sender.address" value={senderAddress} onChange={(e) => setSenderAddress(e.target.value)} required /></Field>
            </div>
            <Field label={t.form.shopName} htmlFor="shopName" hint={t.form.shopHint} optional={optional}>
              <Input id="shopName" name="shopName" defaultValue={shopName} placeholder={isCompany ? shopName : "facebook.com/…"} />
            </Field>
          </CardContent>
        </Card>
        </fieldset>

        <fieldset ref={(el) => { sections.current[1] = el; }} hidden={step !== 1}>
        <Card>
          <CardHeader><CardTitle>{t.form.recipient}</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.firstName} htmlFor="recipient.firstName"><Input id="recipient.firstName" name="recipient.firstName" required /></Field>
            <Field label={t.auth.lastName} htmlFor="recipient.lastName"><Input id="recipient.lastName" name="recipient.lastName" required /></Field>
            <Field label={t.auth.phone} htmlFor="recipient.phone"><Input id="recipient.phone" name="recipient.phone" type="tel" required /></Field>
            <Field label={t.form.zone} htmlFor="recipient.zoneId"><ZoneSelect name="recipient.zoneId" zones={zones} value={recipientZone} onChange={setRecipientZone} /></Field>
            <Field label={t.form.address} htmlFor="recipient.address" className="sm:col-span-2"><Input id="recipient.address" name="recipient.address" required /></Field>
            <Field label={t.form.description} htmlFor="description" className="sm:col-span-2" optional={optional}><Textarea id="description" name="description" rows={2} /></Field>
          </CardContent>
        </Card>
        </fieldset>

        <fieldset ref={(el) => { sections.current[2] = el; }} hidden={step !== 2}>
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
            <Field label={t.form.notify} htmlFor="notify" hint={t.form.notifySoon} optional={optional} className="max-w-xs">
              <NativeSelect id="notify" name="notify" value={notify} onChange={(e) => setNotify(e.target.value as NotifyChannel)}>
                <option value="none">{t.form.notifyNone}</option>
                <option value="sms">{t.form.notifySms}</option>
                <option value="email">{t.form.notifyEmail}</option>
              </NativeSelect>
            </Field>
          </CardContent>
        </Card>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" className="h-11 px-5" onClick={() => setStep(step - 1)}>{t.common.back}</Button>
          )}
          <Button type="submit" size="lg" disabled={pending} className="h-11 flex-1 px-5 text-base sm:flex-none">
            {step < last ? t.common.next : t.form.submit}
          </Button>
          {state?.error && <p className="w-full text-sm text-destructive" role="alert">{t.form.required}</p>}
        </div>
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
              <a href="/help" className="underline underline-offset-4 hover:text-foreground">{t.nav.help}</a>
              {" · "}
              {t.home.tbilisi}: {gel(tariffs.tbilisiTariff)} · {t.home.region}: {gel(tariffs.regionTariff)}
            </p>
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
