import { getT } from "@/lib/i18n/server";
import { TrackSearch } from "@/components/track-search";

export const metadata = { title: "Track" };

export default async function TrackIndex() {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="mb-6 text-2xl font-semibold">{t.track.title}</h1>
      <TrackSearch size="lg" />
    </div>
  );
}
