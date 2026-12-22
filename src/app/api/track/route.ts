import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, getCurrentUser } from "@/lib/auth/session";
import { deviceOf, isBot, overLimit, referrerHost, splitPath, trackKinds, visitorId } from "@/lib/analytics";

const appHost = (() => {
  try {
    return new URL(process.env.APP_URL ?? "").host;
  } catch {
    return null;
  }
})();

export const dynamic = "force-dynamic";

const Body = z.object({
  k: z.enum(trackKinds),
  p: z.string().startsWith("/").max(500),
  l: z.string().max(120).optional(),
  r: z.string().max(1000).optional(),
});

/**
 * The public site reports page views and clicks here (SiteAnalytics). Always
 * answers 204, so a blocked or broken event never shows up in the visitor's
 * console. Bots and logged-in admins are not counted.
 */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  try {
    const h = await headers();
    const ua = h.get("user-agent");
    if (isBot(ua) || h.get("sec-purpose")?.includes("prefetch")) return done;
    const parsed = Body.safeParse(JSON.parse((await request.text()).slice(0, 2000)));
    if (!parsed.success) return done;
    if (await getCurrentUser()) return done;

    const ip = (await clientIp()) ?? "0.0.0.0";
    const visitor = await visitorId(ip, ua!);
    if (overLimit(visitor)) return done;

    const { k, p, l, r } = parsed.data;
    const { locale, path } = splitPath(p);
    const country = h.get("cf-ipcountry");
    await db.visitEvent.create({
      data: {
        visitor,
        kind: k,
        path,
        locale,
        label: l?.trim().slice(0, 120) || null,
        referrer: k === "view" ? referrerHost(r, [h.get("host"), appHost]) : null,
        country: country && /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
        device: deviceOf(ua!),
      },
    });
  } catch (e) {
    console.error("[track]", e);
  }
  return done;
}
