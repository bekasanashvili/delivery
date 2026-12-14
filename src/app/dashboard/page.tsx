import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Ledger, Parcel } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { balanceFor } from "@/lib/parcels";
import { toRows } from "@/lib/parcel-rows";
import { gel } from "@/lib/format";
import { LinkButton } from "@/components/link-button";
import { SenderParcelTable } from "@/components/sender-parcel-table";
import { LedgerList } from "@/components/ledger-list";
import { Stat } from "@/components/stat";

export const metadata = { title: "My parcels" };

export default async function Dashboard() {
  const s = await requireRole("individual");
  const { t, lang } = await getT();
  await dbConnect();
  const key = `user:${s.sub}`;
  const [parcels, balance, ledger] = await Promise.all([
    Parcel.find({ senderUserId: s.sub }).sort({ createdAt: -1 }).limit(100).lean(),
    balanceFor(key),
    Ledger.find({ accountKey: key }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  const rows = await toRows(parcels, lang);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t.dash.myParcels}</h1>
        <LinkButton href="/send"><Plus /> {t.dash.newParcel}</LinkButton>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={t.dash.balance} value={gel(balance)} hint={t.dash.balanceNote} accent />
      </div>
      <SenderParcelTable rows={rows} />
      <section className="grid max-w-xl gap-3">
        <h2 className="font-semibold">{t.dash.ledger}</h2>
        <LedgerList entries={ledger} />
      </section>
    </div>
  );
}
