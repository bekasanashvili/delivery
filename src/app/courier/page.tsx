import { Types } from "mongoose";
import { requireRole } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Parcel, Zone } from "@/lib/models";
import { getT } from "@/lib/i18n/server";
import { getSettings } from "@/lib/parcels";
import { gel, startOfTodayTbilisi } from "@/lib/format";
import { zoneName } from "@/lib/zones";
import type { Status } from "@/lib/constants";
import { CourierCard, type CourierParcel } from "./courier-card";

export const metadata = { title: "My route" };

export default async function CourierPage() {
  const s = await requireRole("courier");
  const { t, lang } = await getT();
  await dbConnect();
  const me = new Types.ObjectId(s.sub);
  const today = startOfTodayTbilisi();

  const [open, doneToday, cash, settings] = await Promise.all([
    Parcel.find({
      $or: [
        { pickupCourierId: me, status: { $in: ["PICKUP_ASSIGNED", "PICKED_UP"] } },
        { deliveryCourierId: me, status: { $in: ["AT_HUB", "OUT_FOR_DELIVERY"] } },
      ],
    }).sort({ createdAt: 1 }).lean(),
    Parcel.countDocuments({
      "statusHistory": { $elemMatch: { byUserId: me, at: { $gte: today }, status: { $in: ["DELIVERED", "FAILED"] } } },
    }),
    Parcel.aggregate<{ total: number }>([
      { $match: { "collected.courierId": me, "collected.method": "cash", "collected.at": { $gte: today } } },
      { $group: { _id: null, total: { $sum: "$collected.amount" } } },
    ]),
    getSettings(),
  ]);

  const zoneIds = [...new Set(open.flatMap((p) => [String(p.sender.zoneId), String(p.recipient.zoneId)]))];
  const zones = new Map((await Zone.find({ _id: { $in: zoneIds } }).lean()).map((z) => [String(z._id), z]));

  const toCard = (p: (typeof open)[number], mode: CourierParcel["mode"]): CourierParcel => {
    const isPickupLeg = mode === "pickup" || mode === "inHand";
    const party = isPickupLeg ? p.sender : p.recipient;
    return {
      id: String(p._id),
      trackingNumber: p.trackingNumber,
      status: p.status as Status,
      mode,
      viaHub: p.viaHub,
      name: `${party.firstName} ${party.lastName}`,
      phone: party.phone,
      address: party.address,
      zone: zoneName(zones.get(String(party.zoneId)), lang),
      shopName: p.shopName ?? undefined,
      description: p.description ?? undefined,
      collect: p.recipientPays,
      // after pickup, show where it's going
      destination: `${zoneName(zones.get(String(p.recipient.zoneId)), lang)} · ${p.recipient.address}`,
    };
  };

  const pickups = open.filter((p) => p.status === "PICKUP_ASSIGNED" && String(p.pickupCourierId) === s.sub).map((p) => toCard(p, "pickup"));
  const inHand = open.filter((p) => p.status === "PICKED_UP" && String(p.pickupCourierId) === s.sub).map((p) => toCard(p, "inHand"));
  const deliveries = open
    .filter((p) => ["AT_HUB", "OUT_FOR_DELIVERY"].includes(p.status) && String(p.deliveryCourierId) === s.sub)
    .sort((a, b) => (a.status === "OUT_FOR_DELIVERY" ? -1 : 1) - (b.status === "OUT_FOR_DELIVERY" ? -1 : 1))
    .map((p) => toCard(p, "delivery"));

  const sections = [
    { key: "pickups", title: t.courier.pickups, items: pickups },
    { key: "inHand", title: t.courier.inHand, items: inHand },
    { key: "deliveries", title: t.courier.deliveries, items: deliveries },
  ];

  return (
    <div className="mx-auto grid max-w-xl gap-6 px-3 py-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">{t.courier.doneToday}</p>
          <p className="text-2xl font-semibold">{doneToday}</p>
        </div>
        <div className="rounded-xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">{t.courier.cashToday}</p>
          <p className="text-2xl font-semibold">{gel(cash[0]?.total ?? 0)}</p>
        </div>
      </div>
      {settings.hubAddress && (
        <p className="text-sm text-muted-foreground">{t.courier.hub}: {settings.hubAddress}</p>
      )}
      {sections.map((sec) => (
        <section key={sec.key} className="grid gap-3">
          <h2 className="flex items-center gap-2 font-semibold">
            {sec.title}
            <span className="rounded-full bg-muted px-2 text-xs text-muted-foreground">{sec.items.length}</span>
          </h2>
          {sec.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.courier.empty}</p>
          ) : (
            sec.items.map((p) => <CourierCard key={p.id} parcel={p} />)
          )}
        </section>
      ))}
    </div>
  );
}
