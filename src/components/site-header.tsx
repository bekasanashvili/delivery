import Link from "next/link";
import { Package } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { homeForRole } from "@/lib/session";
import { APP_NAME } from "@/lib/constants";
import { logoutAction, setLangAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/link-button";
import { ThemeToggle } from "@/components/theme";
import { MobileMenu } from "@/components/mobile-menu";

const HDR = "text-header-foreground/85 hover:bg-white/10 hover:text-gold aria-expanded:bg-white/10";

export async function SiteHeader() {
  const [session, { t, lang }] = await Promise.all([getSession(), getT()]);
  const areaLabel = session
    ? { individual: t.nav.dashboard, company: t.nav.company, courier: t.nav.courier, admin: t.nav.admin }[session.role]
    : null;

  // Rendered twice: inline on wider screens, stacked in the phone menu.
  const links = (m: boolean) => {
    const item = m ? "h-11 w-full justify-start px-3 text-base" : "";
    const ghost = `${HDR} ${item}`;
    return (
      <>
        <LinkButton href="/track" variant="ghost" size="sm" className={ghost}>{t.nav.track}</LinkButton>
        {session?.role !== "courier" && session?.role !== "admin" && (
          <LinkButton href="/send" variant="ghost" size="sm" className={ghost}>{t.nav.send}</LinkButton>
        )}
        <LinkButton href="/help" variant="ghost" size="sm" className={ghost}>{t.nav.help}</LinkButton>
        {session ? (
          <>
            <LinkButton href={homeForRole(session.role)} variant="outline" size="sm" className={`border-gold/60 bg-transparent text-gold hover:bg-gold hover:text-navy ${item}`}>{areaLabel}</LinkButton>
            <form action={logoutAction}>
              <Button variant="ghost" size="sm" className={ghost} type="submit">{t.nav.logout}</Button>
            </form>
          </>
        ) : (
          <>
            <LinkButton href="/login" variant="ghost" size="sm" className={ghost}>{t.nav.login}</LinkButton>
            <LinkButton href="/register" variant="outline" size="sm" className={`border-gold/60 bg-transparent text-gold hover:bg-gold/15 hover:text-gold ${item}`}>{t.nav.register}</LinkButton>
          </>
        )}
        <form action={setLangAction}>
          <input type="hidden" name="lang" value={lang === "ka" ? "en" : "ka"} />
          <Button variant="ghost" size="sm" className={ghost} type="submit" aria-label="Language">
            {m ? t.common.language : lang === "ka" ? "EN" : "ქა"}
          </Button>
        </form>
      </>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gold/25 bg-header text-header-foreground shadow-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
        <Link href="/" className="mr-auto flex items-center gap-2 font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-gold text-navy">
            <Package className="size-4" />
          </span>
          <span className="font-heading text-lg font-semibold tracking-wide">{APP_NAME}</span>
        </Link>
        <nav className="hidden items-center gap-1 text-sm sm:flex">{links(false)}</nav>
        <ThemeToggle />
        <MobileMenu label={t.nav.menu}>{links(true)}</MobileMenu>
      </div>
    </header>
  );
}
