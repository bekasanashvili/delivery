import { ChevronDown } from "lucide-react";
import { dbConnect } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { getSettings } from "@/lib/parcels";
import { gel } from "@/lib/format";
import { LinkButton } from "@/components/link-button";

export const metadata = { title: "Help" };

type QA = { q: string; a: string };

function faq(lang: "ka" | "en", tbilisi: string, region: string): { title: string; items: QA[] } {
  if (lang === "en")
    return {
      title: "Help",
      items: [
        { q: "How much does delivery cost?", a: `${tbilisi} within Tbilisi and ${region} to the regions, per parcel. Pickup from your address is included.` },
        { q: "Who pays the delivery fee?", a: "You choose when you send the parcel: either the fee is taken from the money collected for you, or the recipient pays it on top of the price." },
        { q: "How do I get the money the courier collects?", a: "The courier collects the amount from the recipient. It is added to your balance, minus the delivery fee if you pay it, and we transfer your balance to your bank account. You can see your balance in your account." },
        { q: "What happens if the recipient is not home?", a: "The courier marks the parcel as not delivered and writes the reason. We then try to deliver again or return the parcel to you." },
        { q: "Do I need an account to send a parcel?", a: "No. You can send a parcel without signing up and follow it with the tracking number. With an account you also see all your parcels and your balance in one place." },
        { q: "How do I track a parcel?", a: "Enter the tracking number on the home page or the Track page. You will see each step with its time." },
      ],
    };
  return {
    title: "დახმარება",
    items: [
      { q: "რა ღირს მიწოდება?", a: `თბილისში ${tbilisi}, რეგიონებში ${region}, ერთ ამანათზე. აღება თქვენი მისამართიდან შედის ფასში.` },
      { q: "ვინ იხდის მიწოდების საფასურს?", a: "ამას ამანათის გაგზავნისას თქვენ ირჩევთ: ან საფასური გამოიქვითება თქვენთვის აღებული თანხიდან, ან მიმღები იხდის ფასს ზემოდან." },
      { q: "როგორ მივიღო კურიერის მიერ აღებული თანხა?", a: "კურიერი თანხას მიმღებისგან იღებს. ის ემატება თქვენს ბალანსს (მიწოდების საფასურის გამოკლებით, თუ მას თქვენ იხდით) და ბალანსს გირიცხავთ საბანკო ანგარიშზე. ბალანსს ხედავთ თქვენს ანგარიშში." },
      { q: "რა ხდება, თუ მიმღები სახლში არ არის?", a: "კურიერი ამანათს მონიშნავს როგორც ვერ ჩაბარებულს და მიუთითებს მიზეზს. შემდეგ კიდევ ვცდით მიტანას ან ამანათს გიბრუნებთ." },
      { q: "საჭიროა თუ არა ანგარიში ამანათის გასაგზავნად?", a: "არა. ამანათის გაგზავნა შეგიძლიათ რეგისტრაციის გარეშე და თვალი ადევნოთ თრექინგ ნომრით. ანგარიშით ყველა ამანათსა და ბალანსს ერთ ადგილას ნახავთ." },
      { q: "როგორ ვადევნო თვალი ამანათს?", a: "შეიყვანეთ თრექინგ ნომერი მთავარ გვერდზე ან „თვალყურის“ გვერდზე. ნახავთ ყველა ეტაპს დროსთან ერთად." },
    ],
  };
}

export default async function HelpPage() {
  const { t, lang } = await getT();
  await dbConnect();
  const settings = await getSettings();
  const { title, items } = faq(lang, gel(settings.tbilisiTariff), gel(settings.regionTariff));
  return (
    <div className="mx-auto grid max-w-2xl gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <div className="divide-y rounded-xl border bg-card">
        {items.map((i) => (
          <details key={i.q} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium">
              {i.q}
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-sm text-muted-foreground text-pretty">{i.a}</p>
          </details>
        ))}
      </div>
      <div><LinkButton href="/send" size="lg" className="h-11 bg-gold px-5 text-base text-navy hover:bg-gold/85">{t.home.sendCta}</LinkButton></div>
    </div>
  );
}
