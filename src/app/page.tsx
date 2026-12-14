import { Banknote, MapPin, Truck } from "lucide-react";
import { dbConnect } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { getSettings } from "@/lib/parcels";
import { gel } from "@/lib/format";
import { TrackSearch } from "@/components/track-search";
import { LinkButton } from "@/components/link-button";

export default async function Home() {
  const { t } = await getT();
  await dbConnect();
  const settings = await getSettings();
  const features = [
    { icon: Truck, title: t.home.f1t, text: t.home.f1d },
    { icon: Banknote, title: t.home.f2t, text: t.home.f2d },
    { icon: MapPin, title: t.home.f3t, text: t.home.f3d },
  ];
  return (
    <>
      <section className="relative overflow-hidden border-b">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-gold/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="mb-4 h-px w-16 bg-gold" aria-hidden />
            <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-5xl">{t.home.title}</h1>
            <p className="mt-4 text-lg text-muted-foreground text-pretty">{t.home.subtitle}</p>
          </div>
          <div className="max-w-xl"><TrackSearch size="lg" /></div>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/send" size="lg" className="bg-gold text-navy hover:bg-gold/85">{t.home.sendCta}</LinkButton>
            <LinkButton href="/register?type=company" size="lg" variant="outline" className="border-gold/60 bg-transparent hover:bg-gold/10">{t.home.businessCta}</LinkButton>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border bg-card p-5">
            <span className="mb-3 grid size-10 place-items-center rounded-lg bg-gold/20 text-navy ring-1 ring-gold/40 dark:text-gold"><f.icon className="size-5" /></span>
            <h2 className="font-medium">{f.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="mb-4 text-xl font-semibold">{t.home.tariffs}</h2>
        <div className="grid max-w-md grid-cols-2 gap-4">
          <div className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{t.home.tbilisi}</p>
            <p className="text-2xl font-semibold">{gel(settings.tbilisiTariff)}</p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{t.home.region}</p>
            <p className="text-2xl font-semibold">{gel(settings.regionTariff)}</p>
          </div>
        </div>
      </section>
    </>
  );
}
