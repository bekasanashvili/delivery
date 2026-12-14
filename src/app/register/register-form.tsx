"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { registerAction } from "@/app/actions/auth";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";
import { cn } from "@/lib/utils";

export function RegisterForm({ initialType }: { initialType: "individual" | "company" }) {
  const { t } = useT();
  const [type, setType] = useState(initialType);
  const [state, action, pending] = useActionState(registerAction, undefined);
  const err = state?.error === "emailTaken" ? t.auth.emailTaken : state?.error ? t.form.required : null;

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="type" value={type} />
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label={t.auth.accountType}>
        {(["individual", "company"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={type === k}
            onClick={() => setType(k)}
            className={cn("rounded-md py-1.5 text-sm font-medium transition", type === k ? "bg-card shadow-sm" : "text-muted-foreground")}
          >
            {k === "individual" ? t.auth.individual : t.auth.business}
          </button>
        ))}
      </div>
      {type === "company" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.auth.companyName} htmlFor="companyName">
            <Input id="companyName" name="companyName" required />
          </Field>
          <Field label={t.auth.taxId} htmlFor="taxId">
            <Input id="taxId" name="taxId" />
          </Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.auth.firstName} htmlFor="firstName"><Input id="firstName" name="firstName" autoComplete="given-name" required /></Field>
        <Field label={t.auth.lastName} htmlFor="lastName"><Input id="lastName" name="lastName" autoComplete="family-name" required /></Field>
      </div>
      <Field label={t.auth.phone} htmlFor="phone"><Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="5XX XX XX XX" required /></Field>
      <Field label={t.auth.email} htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
      <Field label={t.auth.password} htmlFor="password" hint={t.auth.passwordHint}>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <Button type="submit" disabled={pending}>{t.auth.submitRegister}</Button>
      <p className="text-center text-sm text-muted-foreground">
        {t.auth.haveAccount} <Link className="text-primary underline" href="/login">{t.nav.login}</Link>
      </p>
    </form>
  );
}
