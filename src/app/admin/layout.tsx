import { requireRole } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { AreaNav } from "@/components/area-nav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireRole("admin");
  const { t } = await getT();
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8">
      <h1 className="text-2xl font-semibold">{t.nav.admin}</h1>
      <AreaNav
        items={[
          { href: "/admin", label: t.admin.overview },
          { href: "/admin/parcels", label: t.admin.parcels },
          { href: "/admin/couriers", label: t.admin.couriers },
          { href: "/admin/zones", label: t.admin.zones },
          { href: "/admin/payouts", label: t.admin.payouts },
          { href: "/admin/settings", label: t.admin.settings },
        ]}
      />
      {children}
    </div>
  );
}
