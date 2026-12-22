import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n/localized";
import { getVisitStats, type Row } from "@/lib/queries/visits";
import { Card, PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Статистика" };

const periods = [7, 30, 90, 365] as const;

const pageNames: Record<string, string> = {
  "/": "Главная",
  "/cats": "Каталог котов",
  "/help": "Как помочь",
  "/transparency": "Отчётность",
  "/about": "О нас",
  "/volunteer": "Стать волонтёром",
  "/foster": "Передержка",
  "/partnership": "Партнёрство",
  "/barich": "Коты Барича",
  "/privacy": "Конфиденциальность",
};

const actionNames: Record<string, string> = {
  copy: "Скопировали реквизиты",
  qr_amount: "Выбрали сумму для QR",
  qr_save: "Сохранили QR-код",
  outbound: "Перешли по внешней ссылке",
  share: "Нажали «Поделиться»",
  apply: "Отправили заявку",
  mailto: "Нажали на e-mail",
  phone: "Нажали на телефон",
  lang: "Сменили язык",
};

const applyNames: Record<string, string> = { ADOPTION: "взять кота", VOLUNTEER: "волонтёрство", FOSTER: "передержка", PARTNERSHIP: "партнёрство" };
const deviceNames: Record<string, string> = { mobile: "Телефон", desktop: "Компьютер", tablet: "Планшет" };
const localeNames: Record<string, string> = { ru: "Русский", en: "English", sr: "Srpski" };
const countryName = new Intl.DisplayNames(["ru"], { type: "region" });

const fmt = (v: number) => v.toLocaleString("ru-RU");

function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  if (!pct) return <span className="text-sm text-ink-soft">как в прошлый период</span>;
  return (
    <span className={`text-sm font-semibold ${pct > 0 ? "text-sage" : "text-brick"}`}>
      {pct > 0 ? "▲" : "▼"} {Math.abs(pct)}% к прошлому периоду
    </span>
  );
}

/** A list of names with a thin bar behind each, scaled to the largest value. */
function BarList({ rows, empty = "Пока нет данных" }: { rows: Array<{ name: React.ReactNode; value: number; hint?: string }>; empty?: string }) {
  if (!rows.length) return <p className="text-sm text-ink-soft">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-1.5 text-sm">
      {rows.map((r, i) => (
        <li key={i} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2 py-1">
          <span className="absolute inset-y-0 left-0 rounded-md bg-sage-soft" style={{ width: `${(r.value / max) * 100}%` }} aria-hidden />
          <span className="relative min-w-0 truncate">{r.name}</span>
          <span className="relative shrink-0 tabular-nums font-semibold" title={r.hint}>{fmt(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function Stats({ searchParams }: PageProps<"/admin/stats">) {
  await requireUser(["EDITOR", "FINANCE"]);
  const sp = await searchParams;
  const days = periods.find((p) => String(p) === sp.d) ?? 30;
  const s = await getVisitStats(days);

  // Cat pages are shown apart, with the cat's name instead of its address.
  const catPages = s.pages.filter((p) => p.key?.startsWith("/cats/"));
  const slugs = catPages.map((p) => p.key!.slice(6));
  const cats = slugs.length ? await db.cat.findMany({ where: { slug: { in: slugs } }, select: { slug: true, name: true, id: true } }) : [];
  const catBySlug = new Map(cats.map((c) => [c.slug, c]));
  const otherPages = s.pages.filter((p) => !p.key?.startsWith("/cats/")).slice(0, 15);

  const maxDay = Math.max(...s.series.map((d) => d.visitors), 1);
  const avgPerDay = Math.round(s.current.visitors / days);
  const pagesPerVisitor = s.current.visitors ? (s.current.views / s.current.visitors).toFixed(1).replace(".", ",") : "0";
  const empty = !s.current.views && !s.previous.views;

  const tiles = [
    { label: "Посетители", value: fmt(s.current.visitors), delta: <Delta now={s.current.visitors} before={s.previous.visitors} />, hint: `≈ ${fmt(avgPerDay)} в день` },
    { label: "Просмотры страниц", value: fmt(s.current.views), delta: <Delta now={s.current.views} before={s.previous.views} />, hint: `${pagesPerVisitor} стр. на посетителя` },
    {
      label: "Сделали что-то полезное",
      value: fmt(s.current.actors),
      delta: <Delta now={s.current.actors} before={s.previous.actors} />,
      hint: "скопировали реквизиты, QR, заявка, ссылки",
    },
  ];

  const rowsOf = (rows: Row[], name: (key: string | null) => React.ReactNode) =>
    rows.map((r) => ({ name: name(r.key), value: r.visitors, hint: `${fmt(r.views)} просмотров` }));

  return (
    <div className="max-w-6xl space-y-6">
      <PageTitle
        action={
          <nav className="flex gap-1 rounded-[var(--radius-control)] bg-paper p-1 ring-1 ring-line" aria-label="Период">
            {periods.map((p) => (
              <Link
                key={p}
                href={`/admin/stats?d=${p}`}
                aria-current={p === days ? "page" : undefined}
                className={`rounded-[var(--radius-control)] px-3 py-1.5 text-sm font-semibold ${p === days ? "bg-ink text-milk" : "hover:bg-milk"}`}
              >
                {p === 365 ? "Год" : `${p} дней`}
              </Link>
            ))}
          </nav>
        }
      >
        Статистика сайта
      </PageTitle>

      {empty && (
        <p className="rounded-lg bg-milk px-4 py-3 text-sm">
          Данных пока нет: статистика собирается с момента обновления сайта. Заходы админов, вошедших в панель, и поисковых роботов не считаются.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-[var(--radius-card)] bg-paper p-4 ring-1 ring-line">
            <p className="text-sm text-ink-soft">{tile.label}</p>
            <p className="text-3xl font-bold tabular-nums">{tile.value}</p>
            <p className="text-sm text-ink-soft">{tile.hint}</p>
            <div className="mt-1">{tile.delta}</div>
          </div>
        ))}
      </div>

      <Card title="Посетители по дням">
        <div className="flex h-40 items-end gap-px" role="img" aria-label="Посетители по дням">
          {s.series.map((d) => (
            <div key={d.day} className="group relative flex h-full min-w-0 flex-1 items-end">
              <div className="w-full rounded-t-sm bg-ink/80 group-hover:bg-brick" style={{ height: `${Math.max((d.visitors / maxDay) * 100, d.visitors ? 2 : 0)}%` }} />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs text-milk group-hover:block">
                {new Date(d.day).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}: {d.visitors} чел., {d.views} просм.
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-ink-soft">
          <span>{new Date(s.series[0].day).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}</span>
          <span>сегодня</span>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Что делают на сайте">
          <BarList
            empty="Пока никто ничего не нажимал"
            rows={s.actions.map((a) => ({
              name: (
                <>
                  {actionNames[a.kind] ?? a.kind}
                  {a.label && <span className="text-ink-soft"> · {a.kind === "apply" ? applyNames[a.label] ?? a.label : a.kind === "lang" ? localeNames[a.label] ?? a.label : a.label}</span>}
                </>
              ),
              value: a.count,
              hint: `${fmt(a.visitors)} чел.`,
            }))}
          />
        </Card>

        <Card title="Откуда приходят">
          <BarList rows={s.referrers.map((r) => ({ name: r.key ?? "Напрямую, из мессенджеров и приложений", value: r.visitors }))} />
          <p className="text-xs text-ink-soft">Число посетителей. Instagram, Telegram и WhatsApp часто не сообщают, откуда пришёл человек, такие заходы попадают в «Напрямую».</p>
        </Card>

        <Card title="Популярные страницы">
          <BarList rows={rowsOf(otherPages, (k) => pageNames[k ?? ""] ?? k)} />
        </Card>

        <Card title="Какие коты смотрят">
          <BarList
            empty="Страницы котов пока не открывали"
            rows={rowsOf(catPages.slice(0, 15), (k) => {
              const cat = catBySlug.get(k!.slice(6));
              return cat ? <Link href={`/admin/cats/${cat.id}`} className="underline-offset-2 hover:underline">{t(cat.name, "ru")}</Link> : k;
            })}
          />
        </Card>

        <Card title="Страны">
          <BarList rows={rowsOf(s.countries, (k) => (k ? countryName.of(k) ?? k : "Неизвестно"))} />
        </Card>

        <div className="grid gap-6 sm:grid-cols-2">
          <Card title="Устройства">
            <BarList rows={rowsOf(s.devices, (k) => deviceNames[k ?? ""] ?? "—")} />
          </Card>
          <Card title="Язык сайта">
            <BarList rows={rowsOf(s.locales, (k) => localeNames[k ?? ""] ?? "—")} />
          </Card>
        </div>
      </div>

      <p className="text-xs text-ink-soft">
        Посетитель считается один раз в день: без cookies и без сохранения IP-адресов, поэтому один человек, зашедший в разные дни, считается несколько раз.
        Заходы вошедших админов и поисковых роботов не учитываются. Данные хранятся 400 дней.
      </p>
    </div>
  );
}
