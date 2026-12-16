"use client";
import { NativeSelect } from "@/components/field";

/** Select that saves its form as soon as the value changes (no separate button). */
export function AutoSubmitSelect(props: React.ComponentProps<"select">) {
  return <NativeSelect {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
