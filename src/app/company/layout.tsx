import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { db } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { AreaNav } from "@/components/area-nav";
import { LinkButton } from "@/components/link-button";

export default async function CompanyLayout({ children }: LayoutProps<"/company">) {
  const s = await requireRole("company");
  const { t } = await getT();
  await dbConnect();
  const company = await db.companies().findById(s.companyId ?? "");
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{company?.name}</h1>
        <LinkButton href="/send"><Plus /> {t.dash.newParcel}</LinkButton>
      </div>
      <AreaNav
        items={[
          { href: "/company", label: t.company.overview },
          { href: "/company/parcels", label: t.company.parcels },
          { href: "/company/team", label: `${t.company.staff} · ${t.company.addresses}` },
        ]}
      />
      {children}
    </div>
  );
}
