import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { fmt, getDictionary } from "@/lib/i18n/dictionary";
import { getSettings } from "@/lib/settings";
import { getFlaggedCats } from "@/lib/queries/cats";
import { BARICH_FLAG, BARICH_FOOD_KG } from "@/lib/barich";
import { youtubeEmbedUrl, youtubeId } from "@/lib/youtube";
import { formatNumber } from "@/lib/format";
import { CatCard } from "@/components/site/CatCard";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/barich">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMeta(locale, "/barich", { title: dict.seo.barichTitle, description: dict.seo.barichDescription });
}

// Reporting on the 12 December 2026 explosions, in English and in Serbian.
const sources = [
  { href: "https://www.euronews.com/2026/12/13/baric-residents-in-shock-over-devastated-homes-in-aftermath-of-deadly-serbian-factory-blas", label: "Euronews" },
  { href: "https://www.slobodnaevropa.org/a/srbija-baric-beograd-eksplozije-fabrika-detonacije-evakuacija/33918335.html", label: "Radio Slobodna Evropa" },
];

export default async function BarichPage({ params }: PageProps<"/[locale]/barich">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const d = dict.barich;
  const [settings, cats] = await Promise.all([getSettings(), getFlaggedCats(BARICH_FLAG)]);
  const video = youtubeId(settings.barichVideoUrl);

  const stats = [
    { value: `${formatNumber(BARICH_FOOD_KG, locale)}+`, label: d.statFood },
    { value: formatNumber(cats.length, locale), label: d.statRescued },
  ];

  return (
    <>
      <section className="border-b border-line">
        <div className={`mx-auto grid max-w-6xl gap-8 px-4 py-10 md:py-16 ${video ? "lg:grid-cols-[1fr_1.15fr] lg:items-center" : ""}`}>
          <div>
            <p className="eyebrow text-ink-soft">{d.eyebrow}</p>
            <h1 className="mt-4 font-display text-[2.6rem] uppercase !leading-[0.92] sm:text-6xl lg:text-7xl">{d.title}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">{d.lead}</p>
          </div>
          {video && (
            <div className="overflow-hidden rounded-[var(--radius-card)] bg-ink ring-1 ring-line card-shadow">
              <iframe
                src={youtubeEmbedUrl(video)}
                title={d.videoTitle}
                className="aspect-video w-full"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-5 md:grid-cols-[1fr_1fr_auto]">
          <div className="rounded-[var(--radius-card)] bg-paper p-6 ring-1 ring-line card-shadow">
            <h2 className="font-display text-2xl md:text-3xl">{d.helpTitle}</h2>
            <p className="mt-3 text-lg leading-relaxed">{d.helpText}</p>
          </div>
          <div className="rounded-[var(--radius-card)] bg-cream-deep p-6">
            <h2 className="font-display text-2xl md:text-3xl">{d.thanksTitle}</h2>
            <p className="mt-3 text-lg leading-relaxed">{fmt(d.thanksText, { kg: BARICH_FOOD_KG })}</p>
          </div>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-1">
            {stats.map((s) => (
              <div key={s.label} className="rounded-[var(--radius-card)] bg-paper p-4 ring-1 ring-line card-shadow md:min-w-44">
                <dd className="font-display text-5xl">{s.value}</dd>
                <dt className="mt-1 text-xs font-bold uppercase tracking-wider text-ink-soft">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="font-display text-3xl md:text-4xl">{d.catsTitle}</h2>
        {cats.length === 0 ? (
          <p className="mt-4 text-ink-soft">{d.catsEmpty}</p>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cats.map((cat) => (
              <CatCard key={cat.id} cat={cat} locale={locale} dict={dict} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="rounded-[var(--radius-card)] bg-ink p-6 text-milk md:p-10">
          <h2 className="font-display text-3xl md:text-4xl">{d.ctaTitle}</h2>
          <p className="mt-3 max-w-2xl text-lg opacity-90">{d.ctaText}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/${locale}/help`} className="rounded-[var(--radius-control)] bg-brick px-6 py-3.5 font-bold uppercase text-white hover:bg-brick-dark">
              {d.ctaDonate}
            </Link>
            <Link href={`/${locale}/foster`} className="rounded-[var(--radius-control)] bg-milk px-6 py-3.5 font-bold uppercase text-ink hover:opacity-90">
              {d.ctaFoster}
            </Link>
          </div>
        </div>
        <p className="mt-6 text-sm text-ink-soft">
          {d.sources}{" "}
          {sources.map((s, i) => (
            <span key={s.href}>
              {i > 0 && " · "}
              <a href={s.href} target="_blank" rel="noopener" className="underline hover:text-brick">{s.label}</a>
            </span>
          ))}
        </p>
      </section>
    </>
  );
}
