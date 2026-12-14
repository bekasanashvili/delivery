import { redirect } from "next/navigation";
import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { getSettings } from "@/lib/parcels";
import { getZoneOptions } from "@/lib/zones";
import { Company, User } from "@/lib/models";
import { ParcelForm, type SenderDefaults } from "./parcel-form";

export const metadata = { title: "Send a parcel" };

export default async function SendPage() {
  const session = await getSession();
  if (session?.role === "courier" || session?.role === "admin") redirect("/");
  await dbConnect();
  const { t } = await getT();
  const [zones, settings] = await Promise.all([getZoneOptions(), getSettings()]);

  let defaults: SenderDefaults | undefined;
  let savedAddresses: { id: string; label: string; address: string; zoneId: string; phone?: string }[] = [];
  let shopName: string | undefined;
  if (session) {
    const user = await User.findById(session.sub).lean();
    if (user) defaults = { firstName: user.firstName, lastName: user.lastName, phone: user.phone, email: user.email };
    if (session.companyId) {
      const company = await Company.findById(session.companyId).lean();
      shopName = company?.name;
      savedAddresses = (company?.pickupAddresses ?? []).map((a) => ({
        id: String(a._id),
        label: a.label,
        address: a.address,
        zoneId: String(a.zoneId),
        phone: a.phone ?? undefined,
      }));
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-semibold">{t.form.title}</h1>
      {!session && <p className="mb-6 text-sm text-muted-foreground">{t.form.guestNote}</p>}
      <div className={session ? "mt-6" : ""}>
        <ParcelForm
          zones={zones}
          tariffs={{ tbilisiTariff: settings.tbilisiTariff, regionTariff: settings.regionTariff }}
          defaults={defaults}
          savedAddresses={savedAddresses}
          shopName={shopName}
          isCompany={session?.role === "company"}
        />
      </div>
    </div>
  );
}
