"use client";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/client";
import type { FormState } from "@/app/actions/auth";

/** Form bound to a server action returning FormState; shows a toast and resets on success. */
export function ActionForm({
  action,
  children,
  className,
  reset = true,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  reset?: boolean;
}) {
  const { t } = useT();
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state) return;
    if (state.error) toast.error(state.error === "emailTaken" ? t.auth.emailTaken : state.error === "required" ? t.form.required : t.common.error);
    else if (state.ok) {
      toast.success(t.admin.saved);
      if (reset) ref.current?.reset();
    }
  }, [state, reset, t]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
    </form>
  );
}
