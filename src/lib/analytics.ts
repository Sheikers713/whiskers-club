import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { belgradeDay } from "./analytics-utils";

export * from "./analytics-utils";

/**
 * Site statistics without cookies or stored IP addresses.
 *
 * A visitor is `sha256(daily salt + IP + browser)`. The salt is random, kept in
 * SiteSetting and replaced every day (Belgrade time), and the old one is thrown
 * away: the same person counts once per day, and nobody (us included) can tell
 * who it was or link two days together. That is why no consent banner is needed.
 */

const SALT_KEY = "analyticsSalt";
const KEEP_DAYS = 400;

let cached: { day: string; salt: Promise<string> } | null = null;

/** One lookup per day; parallel first requests share it, so they get the same salt. */
function dailySalt(): Promise<string> {
  const day = belgradeDay();
  if (cached?.day !== day) {
    const salt = loadSalt(day);
    cached = { day, salt };
    salt.catch(() => (cached = null));
  }
  return cached.salt;
}

async function loadSalt(day: string): Promise<string> {
  const row = await db.siteSetting.findUnique({ where: { key: SALT_KEY } });
  const saved = row?.value as { day?: string; salt?: string } | undefined;
  if (saved?.day === day && saved.salt) return saved.salt;
  // New day: a fresh salt; the old one is overwritten and gone.
  const salt = randomBytes(32).toString("hex");
  await db.siteSetting.upsert({ where: { key: SALT_KEY }, create: { key: SALT_KEY, value: { day, salt } }, update: { value: { day, salt } } });
  // Once a day is also a good moment to drop old rows.
  await db.visitEvent.deleteMany({ where: { at: { lt: new Date(Date.now() - KEEP_DAYS * 24 * 3600 * 1000) } } }).catch(() => {});
  return salt;
}

export async function visitorId(ip: string, ua: string): Promise<string> {
  const salt = await dailySalt();
  return createHash("sha256").update(`${salt}|${ip}|${ua}`).digest("hex").slice(0, 16);
}

// Per-visitor cap against floods: a real person doesn't send 300 events an hour.
const recent = new Map<string, { hour: number; n: number }>();
export function overLimit(visitor: string): boolean {
  const hour = Math.floor(Date.now() / 3600_000);
  const r = recent.get(visitor);
  if (!r || r.hour !== hour) {
    if (recent.size > 50_000) recent.clear();
    recent.set(visitor, { hour, n: 1 });
    return false;
  }
  return ++r.n > 300;
}
