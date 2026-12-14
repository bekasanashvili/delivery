import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { getT } from "@/lib/i18n/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

async function goTrack(fd: FormData) {
  "use server";
  const n = String(fd.get("number") ?? "").replace(/\D/g, "");
  if (n) redirect(`/track/${n}`);
}

export async function TrackSearch({ defaultValue, size = "default" }: { defaultValue?: string; size?: "default" | "lg" }) {
  const { t } = await getT();
  return (
    <form action={goTrack} className="flex w-full gap-2">
      <Input
        name="number"
        inputMode="numeric"
        defaultValue={defaultValue}
        placeholder={t.home.trackPlaceholder}
        aria-label={t.track.number}
        className={size === "lg" ? "h-11 bg-card text-base text-card-foreground" : "bg-card"}
        required
      />
      <Button type="submit" size={size === "lg" ? "lg" : "default"} className={size === "lg" ? "h-11" : ""}>
        <Search /> {t.home.trackButton}
      </Button>
    </form>
  );
}
