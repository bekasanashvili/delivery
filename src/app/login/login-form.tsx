"use client";
import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

export function LoginForm({ next, denied }: { next?: string; denied?: boolean }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="grid gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {denied && <p className="text-sm text-destructive">{t.auth.denied}</p>}
      <Field label={t.auth.email} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t.auth.password} htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state?.error && <p className="text-sm text-destructive">{t.auth.invalid}</p>}
      <Button type="submit" disabled={pending}>{t.auth.submitLogin}</Button>
      <p className="text-center text-sm text-muted-foreground">
        {t.auth.noAccount} <Link className="text-primary underline" href="/register">{t.nav.register}</Link>
      </p>
    </form>
  );
}
