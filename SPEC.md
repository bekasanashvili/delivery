# Delivery Platform — MVP Spec (draft for review)

Stack: **Next.js (App Router, fullstack) · MongoDB (Mongoose) · Tailwind + shadcn/ui · JWT auth · Vercel**
Languages: **Georgian + English** (switchable). Courier UI: **mobile-friendly PWA**.

> Open items are marked **TBD**.

---

## 1. Roles

| Role | What they do |
|---|---|
| **Individual sender** | Registers parcels for pickup (registered, or as a guest). |
| **Company** | Business account with staff users, bulk parcels, stats, saved pickup addresses, balance. |
| **Courier** | Sees today's pickups/deliveries, updates statuses, records proof. |
| **Admin / dispatcher** | Manages zones, tariffs, couriers, companies, payouts; overrides assignments. |

## 2. Auth
- Sign up / sign in with **email or phone + password**, issued **JWT** (httpOnly cookie, access + refresh).
- Passwords hashed (bcrypt). Role stored on the user; route protection via middleware.
- **Later:** Google sign in.
- **Guest parcels:** individuals can create a parcel without an account (name + phone); they get a tracking number. Registered users get history, balance, payouts.

## 3. Parcel creation (sender form)
Sender / pickup:
- First name, last name, phone
- Pickup address (+ zone/district)
- **Shop name** (free text, e.g. Facebook/Instagram page name) — optionally linked to a registered company

Recipient / delivery:
- Name, phone, delivery address, zone/district (Tbilisi or region)

Payment:
- **Goods payment:** `prepaid` or `cash on delivery (COD)`; if COD → **amount to collect**
- **Delivery fee payer** (sender chooses): `deducted from sender payout` | `sender pays` | `recipient pays`
- Notification preference (sender chooses): none / SMS / email (Phase 2 sending)

### Price calculation (shown live in the form)
```
tariff        = zone is Tbilisi ? TBILISI_TARIFF : REGION_TARIFF
if COD and fee deducted from payout:
    recipient pays  = codAmount
    sender receives = codAmount − tariff
if COD and recipient pays fee:
    recipient pays  = codAmount + tariff
    sender receives = codAmount
if prepaid and recipient pays fee:
    recipient pays  = tariff
if prepaid and sender pays fee:
    recipient pays  = 0;  sender is charged tariff
```
Starting tariffs: **Tbilisi = 5 ₾, Region = 10 ₾** (placeholders; admin-editable in settings).

## 4. Tracking number
- Numeric, sequential, e.g. `100045821` (atomic counter in MongoDB).
- Public page `/track/[number]` (no login) shows the status timeline.

## 5. Statuses
```
CREATED → PICKUP_ASSIGNED → PICKED_UP → AT_HUB → OUT_FOR_DELIVERY → DELIVERED
                                                                  ↘ FAILED → (retry) / RETURNED
```
- **Hub routing:** one central hub. Regional parcels always go via the hub. Tbilisi parcels can go via the hub or direct (pickup courier delivers; skips `AT_HUB`). Configurable per parcel/setting.
- Every change is stored in a `statusHistory` array (status, time, courier, note).

## 6. Courier app (PWA)
- **Today** tab split into *Pickups* and *Deliveries*.
- Actions: Picked up → Dropped at hub / Out for delivery → Delivered / Failed.
- Shows the amount to collect on COD parcels; records how it was paid (cash / card / offline).
- Proof: status tap (Phase 1); failure reason required (Phase 1); photo + recipient OTP (Phase 2).
- Courier's daily cash total to hand over.

## 7. Zones & assignment
- **Phase 1:** admin-defined zones (Tbilisi districts + regions list). Couriers are linked to zones. New parcels are **auto-assigned** to a courier in the pickup zone (least-loaded today); admin can reassign.
- **Phase 2:** map polygons (Google Maps/Mapbox) for zones.

## 8. Company features
- Staff accounts under one company (owner + members)
- Saved pickup addresses (default warehouse/shop)
- Stats: parcels per day, delivered / failed / in progress, COD collected, money owed
- **Bulk upload** via Excel/CSV (Phase 2)

## 9. Money & payouts
- Ledger per sender: COD collected minus tariffs = **balance owed**.
- Daily report per sender and per courier.
- Admin marks payouts as done (manual bank transfer, Phase 1).
- **Later:** automatic bank transfer (needs a bank API; not in MVP).
- Card payments: Phase 1 records "paid by card" manually; Phase 2 integrates **BOG** and **TBC/Flitt** payment links.

## 10. Data model (MongoDB)
- `users` { name, email, phone, passwordHash, role, companyId?, zoneIds? (courier) }
- `companies` { name, ownerId, pickupAddresses[], payoutDetails }
- `zones` { name_ka, name_en, type: tbilisi|region }
- `parcels` { trackingNumber, senderUserId?, guestSender?, companyId?, shopName, pickup{}, recipient{}, zoneFrom, zoneTo, viaHub, paymentType, codAmount, feePayer, tariff, recipientPays, senderReceives, status, statusHistory[], pickupCourierId, deliveryCourierId, collectedBy{method, amount}, failReason }
- `settings` { tbilisiTariff, regionTariff }
- `ledger` { userId/companyId, parcelId, type: cod|fee|payout, amount, createdAt }
- `counters` { _id: "tracking", seq }

## 11. Phases
**Phase 1 (core MVP):** auth + roles, parcel form + pricing, guest parcels, tracking page, statuses + history, courier PWA, district zones + auto-assign, cash COD, balances + manual payouts, company staff/addresses/stats, admin panel, ka/en.

**Phase 2:** BOG + TBC card payments, SMS + email notifications (sender picks), photo + OTP proof, map-polygon zones, Excel/CSV bulk upload, Google sign in, automatic bank payouts.

## 12. Open questions (TBD)
1. ~~Tariff amounts~~ — set to 5 ₾ / 10 ₾ for now.
2. Full list of Tbilisi districts and regions to seed.
3. Anything extra in the reference PDF (it couldn't be opened from the Notes app folder).
