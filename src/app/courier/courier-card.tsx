"use client";
import { useState, useTransition } from "react";
import { MapPin, Phone, Store } from "lucide-react";
import { toast } from "sonner";
import { courierActionAction } from "@/app/actions/courier";
import { useT } from "@/lib/i18n/client";
import { gel } from "@/lib/format";
import type { CollectMethod, Status } from "@/lib/constants";
import type { CourierAction } from "@/lib/parcels";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";

export type CourierParcel = {
  id: string;
  trackingNumber: string;
  status: Status;
  mode: "pickup" | "inHand" | "delivery";
  viaHub: boolean;
  name: string;
  phone: string;
  address: string;
  zone: string;
  shopName?: string;
  description?: string;
  collect: number;
  destination: string;
};

export function CourierCard({ parcel: p }: { parcel: CourierParcel }) {
  const { t } = useT();
  const [pending, start] = useTransition();
  const [dialog, setDialog] = useState<"deliver" | "fail" | null>(null);
  const [method, setMethod] = useState<CollectMethod>("cash");
  const [reason, setReason] = useState("");

  function run(action: CourierAction, extra: Record<string, string> = {}) {
    const fd = new FormData();
    fd.set("id", p.id);
    fd.set("action", action);
    for (const [k, v] of Object.entries(extra)) fd.set(k, v);
    start(async () => {
      const r = await courierActionAction(fd);
      if (r.error) toast.error(t.common.error);
      else setDialog(null);
    });
  }

  const actions: { action: CourierAction; label: string; variant?: "outline" | "destructive" }[] = [];
  if (p.status === "PICKUP_ASSIGNED") actions.push({ action: "pickup", label: t.courier.pickup });
  if (p.status === "PICKED_UP") actions.push(p.viaHub ? { action: "toHub", label: t.courier.toHub } : { action: "startDelivery", label: t.courier.startDelivery });
  if (p.status === "AT_HUB") actions.push({ action: "takeFromHub", label: t.courier.takeFromHub });

  return (
    <Card size="sm">
      <CardContent className="grid gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-sm text-muted-foreground">#{p.trackingNumber}</p>
            <p className="font-medium">{p.name}</p>
          </div>
          <StatusBadge status={p.status} />
        </div>
        <div className="grid gap-1.5 text-sm">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.address}, ${p.zone}, Georgia`)}`}
            target="_blank"
            rel="noreferrer"
            className="flex gap-2 underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-primary"
            aria-label={`${t.common.openMap}: ${p.zone} · ${p.address}`}
          >
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />{p.zone} · {p.address}
          </a>
          {p.shopName && <p className="flex gap-2"><Store className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{p.shopName}</p>}
          {p.mode === "inHand" && <p className="text-muted-foreground">→ {p.destination}</p>}
          {p.description && <p className="text-muted-foreground">{p.description}</p>}
        </div>
        {p.mode === "delivery" && (
          <div className={cn("rounded-lg px-3 py-2 text-sm", p.collect > 0 ? "bg-gold/15 text-foreground ring-1 ring-gold/40" : "bg-muted text-muted-foreground")}>
            {p.collect > 0 ? <>{t.courier.collect}: <span className="text-lg font-semibold">{gel(p.collect)}</span></> : t.courier.nothingToCollect}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <a href={`tel:${p.phone}`} className="inline-flex h-11 items-center gap-1.5 rounded-lg border px-4 text-sm hover:bg-muted">
            <Phone className="size-4" /> {t.courier.call}
          </a>
          {actions.map((a) => (
            <Button key={a.action} className="h-11 flex-1 text-base" disabled={pending} onClick={() => run(a.action)}>{a.label}</Button>
          ))}
          {p.status === "OUT_FOR_DELIVERY" && (
            <>
              <Button className="h-11 flex-1 text-base" disabled={pending} onClick={() => (p.collect > 0 ? setDialog("deliver") : run("deliver"))}>{t.courier.deliver}</Button>
              <Button variant="destructive" className="h-11 px-4" disabled={pending} onClick={() => setDialog("fail")}>{t.courier.fail}</Button>
            </>
          )}
        </div>
      </CardContent>

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialog === "deliver" ? `${t.courier.method} · ${gel(p.collect)}` : t.courier.reason}</DialogTitle>
          </DialogHeader>
          {dialog === "deliver" ? (
            <div className="grid grid-cols-3 gap-2">
              {(["cash", "card", "offline"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={cn("h-12 rounded-lg border text-sm", method === m && "border-primary bg-primary/5 ring-1 ring-primary")}
                >
                  {t.courier[m]}
                </button>
              ))}
            </div>
          ) : (
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} autoFocus />
          )}
          <DialogFooter>
            <Button
              className="h-11 w-full text-base sm:w-auto"
              disabled={pending || (dialog === "fail" && !reason.trim())}
              onClick={() => (dialog === "deliver" ? run("deliver", { method }) : run("fail", { reason }))}
            >
              {t.courier.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
