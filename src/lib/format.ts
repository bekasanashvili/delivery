import type { Lang } from "./i18n/dictionaries";

export const gel = (n: number) => `${(Math.round(n * 100) / 100).toFixed(2)} ₾`;

export function fmtDate(d: Date | string | undefined, lang: Lang, withTime = true) {
  if (!d) return "";
  return new Intl.DateTimeFormat(lang === "ka" ? "ka-GE" : "en-GB", {
    timeZone: "Asia/Tbilisi",
    day: "2-digit",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(d));
}

/** Start of today in Tbilisi (UTC+4, no DST). */
export function startOfTodayTbilisi() {
  const now = new Date();
  const tb = new Date(now.getTime() + 4 * 3600_000);
  tb.setUTCHours(0, 0, 0, 0);
  return new Date(tb.getTime() - 4 * 3600_000);
}

export const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);
