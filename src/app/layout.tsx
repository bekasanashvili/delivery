import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono, Noto_Sans_Georgian, Noto_Serif_Georgian } from "next/font/google";
import "./globals.css";
import { getLang } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme";
import { APP_NAME } from "@/lib/constants";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const georgian = Noto_Sans_Georgian({ variable: "--font-georgian", subsets: ["georgian"] });
const display = Cormorant_Garamond({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const georgianSerif = Noto_Serif_Georgian({ variable: "--font-georgian-serif", subsets: ["georgian"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Parcel pickup and delivery across Georgia",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#10182f" }, { media: "(prefers-color-scheme: dark)", color: "#0a1022" }], width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    <html lang={lang} suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} ${georgian.variable} ${display.variable} ${georgianSerif.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
        <I18nProvider lang={lang}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <Toaster richColors position="top-center" />
        </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
