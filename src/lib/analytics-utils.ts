/** Pure helpers for site statistics (see analytics.ts); safe to unit-test. */

/** Actions the site sends besides page views; anything else is dropped. */
export const trackKinds = ["view", "copy", "qr_save", "qr_amount", "share", "outbound", "mailto", "phone", "apply", "lang"] as const;
export type TrackKind = (typeof trackKinds)[number];

// Link previews (Telegram, WhatsApp) don't run scripts, so they never reach us; this catches the rest.
// Not "telegram": the in-app browser on Android says "Telegram-Android".
const BOT = /bot|crawl|spider|slurp|preview|fetch|monitor|headless|lighthouse|pingdom|uptime|curl|wget|python|axios|node-fetch|go-http|java\/|facebookexternalhit|vkshare|embedly|quora|bitly|okhttp|scrapy|ahrefs|semrush|bingpreview/i;

export function isBot(ua: string | null): boolean {
  return !ua || ua.length < 20 || BOT.test(ua);
}

export function deviceOf(ua: string): "mobile" | "tablet" | "desktop" {
  if (/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android|IEMobile|Opera Mini/i.test(ua)) return "mobile";
  return "desktop";
}

/** Today's date in Belgrade, e.g. 2026-12-22. */
export function belgradeDay(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/Belgrade" });
}

/** `/ru/cats/garfild?x=1` -> { locale: "ru", path: "/cats/garfild" } */
export function splitPath(raw: string): { locale: string | null; path: string } {
  const clean = raw.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const m = clean.match(/^\/(en|ru|sr)(\/.*)?$/);
  if (!m) return { locale: null, path: clean.slice(0, 200) };
  return { locale: m[1], path: (m[2] ?? "/").slice(0, 200) };
}

/** Host of an external referrer; null for our own site, empty or broken values. */
export function referrerHost(ref: string | null | undefined, ownHosts: (string | null | undefined)[]): string | null {
  if (!ref) return null;
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "").replace(/^(m|l|lm)\.facebook\.com$/, "facebook.com");
    const own = ownHosts.filter(Boolean).map((h) => h!.replace(/:\d+$/, "").replace(/^www\./, ""));
    if (!host || own.includes(host)) return null;
    // Android apps send android-app://org.telegram.messenger etc.
    return host.slice(0, 100);
  } catch {
    return null;
  }
}
