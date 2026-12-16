"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

/** Phone-only header menu; closes itself after navigating. */
export function MobileMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  return (
    <details ref={ref} className="group sm:hidden">
      <summary
        aria-label={label}
        className="grid size-10 cursor-pointer list-none place-items-center rounded-lg text-header-foreground/85 hover:bg-white/10 hover:text-gold group-open:bg-white/10 [&::-webkit-details-marker]:hidden"
      >
        <Menu className="size-5" />
      </summary>
      <div className="absolute inset-x-0 top-full grid gap-1 border-b border-gold/25 bg-header p-3 shadow-lg">{children}</div>
    </details>
  );
}
