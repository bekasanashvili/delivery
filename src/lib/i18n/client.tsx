"use client";
import { createContext, useContext } from "react";
import { dictionaries, type Lang } from "./dictionaries";

const Ctx = createContext<Lang>("ka");

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export function useT() {
  const lang = useContext(Ctx);
  return { t: dictionaries[lang], lang };
}
