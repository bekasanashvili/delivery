import "server-only";
import { cookies } from "next/headers";
import { dictionaries, type Lang } from "./dictionaries";

export const LANG_COOKIE = "lang";

export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return v === "en" ? "en" : "ka";
}

export async function getT() {
  const lang = await getLang();
  return { t: dictionaries[lang], lang };
}
