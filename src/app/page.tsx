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
    // Fill the screen: the hero absorbs spare height so no empty band sits under the features.
    <div className="flex min-h-[calc(100svh-3.5rem-1px)] flex-col">
      <section className="relative flex flex-1 items-center overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-gold/10 blur-3xl" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-[1.25fr_1fr] md:py-16">
          <div className="grid gap-8">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold text-balance md:text-5xl">{t.home.title}</h1>
              <p className="mt-4 text-lg text-muted-foreground text-pretty">{t.home.subtitle}</p>
            </div>
            <div className="max-w-xl"><TrackSearch size="lg" /></div>
            <div className="flex flex-wrap gap-3">
              <LinkButton href="/send" size="lg" className="h-11 bg-gold px-5 text-base text-navy hover:bg-gold/85">{t.home.sendCta}</LinkButton>
              <LinkButton href="/register?type=company" size="lg" variant="outline" className="h-11 border-gold/60 bg-transparent px-5 text-base hover:bg-gold/10">{t.home.businessCta}</LinkButton>
            </div>
          </div>
          <div className="rounded-2xl border border-gold/40 bg-card p-6 shadow-[0_12px_40px_-16px_rgb(0_0_0/0.35)]">
            <h2 className="text-xs font-bold text-muted-foreground">{t.home.pricesTitle}</h2>
            <dl className="mt-4 grid grid-cols-2 divide-x">
              <div className="pr-4">
                <dt className="text-sm">{t.home.tbilisi}</dt>
                <dd className="mt-1 whitespace-nowrap font-sans text-3xl font-semibold tabular-nums text-primary lg:text-4xl">{gel(settings.tbilisiTariff)}</dd>
              </div>
              <div className="pl-4">
                <dt className="text-sm">{t.home.region}</dt>
                <dd className="mt-1 whitespace-nowrap font-sans text-3xl font-semibold tabular-nums text-primary lg:text-4xl">{gel(settings.regionTariff)}</dd>
              </div>
            </dl>
            <p className="mt-5 border-t pt-4 text-sm text-muted-foreground text-pretty">{t.home.priceNote}</p>
          </div>
        </div>
      </section>
      <section className="border-t">
        <div className="mx-auto max-w-6xl px-4 py-6">
        <ul className="grid gap-6 md:grid-cols-3">
          {features.map((f) => (
            <li key={f.title} className="flex gap-3">
              <f.icon className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              <div>
                <h2 className="text-sm font-bold">{f.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground text-pretty">{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
        </div>
      </section>
    </div>
  );
}
