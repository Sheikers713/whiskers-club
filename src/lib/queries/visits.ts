import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "../db";

/** Numbers for the admin «Статистика» page; one Belgrade day per bucket. */

const n = (v: unknown) => Number(v ?? 0);
const DAY = `to_char(("at" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Belgrade', 'YYYY-MM-DD')`;

export type Row = { key: string | null; views: number; visitors: number };
export type ActionRow = { kind: string; label: string | null; count: number; visitors: number };

async function totals(from: Date, to: Date) {
  const [r] = await db.$queryRaw<Array<{ views: bigint; visitors: bigint; actors: bigint }>>`
    SELECT count(*) FILTER (WHERE kind = 'view') AS views,
           count(DISTINCT visitor) FILTER (WHERE kind = 'view') AS visitors,
           count(DISTINCT visitor) FILTER (WHERE kind <> 'view' AND kind <> 'lang') AS actors
    FROM "VisitEvent" WHERE "at" >= ${from} AND "at" < ${to}`;
  return { views: n(r?.views), visitors: n(r?.visitors), actors: n(r?.actors) };
}

/** Views and visitors grouped by one column (path, referrer, country, ...). */
async function grouped(column: "path" | "referrer" | "country" | "device" | "locale", from: Date, limit: number): Promise<Row[]> {
  const col = Prisma.raw(`"${column}"`);
  const rows = await db.$queryRaw<Array<{ key: string | null; views: bigint; visitors: bigint }>>`
    SELECT ${col} AS key, count(*) AS views, count(DISTINCT visitor) AS visitors
    FROM "VisitEvent" WHERE kind = 'view' AND "at" >= ${from}
    GROUP BY 1 ORDER BY visitors DESC, views DESC LIMIT ${limit}`;
  return rows.map((r) => ({ key: r.key, views: n(r.views), visitors: n(r.visitors) }));
}

export async function getVisitStats(days: number) {
  const now = new Date();
  const from = new Date(now.getTime() - days * 24 * 3600 * 1000);
  const prevFrom = new Date(from.getTime() - days * 24 * 3600 * 1000);

  const [current, previous, daily, pages, referrers, direct, countries, devices, locales, actions] = await Promise.all([
    totals(from, now),
    totals(prevFrom, from),
    db.$queryRaw<Array<{ day: string; views: bigint; visitors: bigint }>>`
      SELECT ${Prisma.raw(DAY)} AS day, count(*) AS views, count(DISTINCT visitor) AS visitors
      FROM "VisitEvent" WHERE kind = 'view' AND "at" >= ${from}
      GROUP BY 1 ORDER BY 1`,
    grouped("path", from, 200),
    db.$queryRaw<Array<{ key: string; visitors: bigint }>>`
      SELECT referrer AS key, count(DISTINCT visitor) AS visitors
      FROM "VisitEvent" WHERE kind = 'view' AND referrer IS NOT NULL AND "at" >= ${from}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 15`,
    // Visitors who came with no referrer at all: typed the address, a bookmark, a messenger or an app.
    db.$queryRaw<Array<{ visitors: bigint }>>`
      SELECT count(*) AS visitors FROM (
        SELECT visitor FROM "VisitEvent" WHERE kind = 'view' AND "at" >= ${from}
        GROUP BY visitor HAVING bool_and(referrer IS NULL)) v`,
    grouped("country", from, 12),
    grouped("device", from, 5),
    grouped("locale", from, 5),
    db.$queryRaw<Array<{ kind: string; label: string | null; count: bigint; visitors: bigint }>>`
      SELECT kind, label, count(*) AS count, count(DISTINCT visitor) AS visitors
      FROM "VisitEvent" WHERE kind <> 'view' AND "at" >= ${from}
      GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 60`,
  ]);

  // Every day of the period, zeros included, so gaps show on the chart.
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const series: Array<{ day: string; views: number; visitors: number }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 24 * 3600 * 1000).toLocaleDateString("en-CA", { timeZone: "Europe/Belgrade" });
    if (series.at(-1)?.day === day) continue;
    const d = byDay.get(day);
    series.push({ day, views: n(d?.views), visitors: n(d?.visitors) });
  }

  return {
    current,
    previous,
    series,
    pages,
    referrers: [
      ...referrers.map((r) => ({ key: r.key, visitors: n(r.visitors) })),
      { key: null, visitors: n(direct[0]?.visitors) },
    ].sort((a, b) => b.visitors - a.visitors),
    countries,
    devices,
    locales,
    actions: actions.map((a) => ({ kind: a.kind, label: a.label, count: n(a.count), visitors: n(a.visitors) })),
  };
}
