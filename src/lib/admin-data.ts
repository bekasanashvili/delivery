import "server-only";
import { db } from "./models";
import { startOfTodayTbilisi } from "./format";

export async function courierOptions() {
  const couriers = await db.users().find({ role: "courier" }, { sort: { active: -1, firstName: 1 } });
  return couriers.map((c) => ({ id: String(c._id), name: `${c.firstName} ${c.lastName}`, active: c.active, zoneIds: (c.zoneIds ?? []).map(String) }));
}

export async function courierCashToday() {
  return db.parcels().aggregate<{ _id: string; cash: number; card: number; offline: number; n: number }>([
    { $match: { "collected.at": { $gte: startOfTodayTbilisi() } } },
    {
      $group: {
        _id: "$collected.courierId",
        cash: { $sum: { $cond: [{ $eq: ["$collected.method", "cash"] }, "$collected.amount", 0] } },
        card: { $sum: { $cond: [{ $eq: ["$collected.method", "card"] }, "$collected.amount", 0] } },
        offline: { $sum: { $cond: [{ $eq: ["$collected.method", "offline"] }, "$collected.amount", 0] } },
        n: { $sum: 1 },
      },
    },
  ]);
}
