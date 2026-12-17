import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/localized";
import { getSettings } from "@/lib/settings";
import { getCatsWithActiveCampaign, getHomeCats } from "@/lib/queries/cats";
import { getHomeStats } from "@/lib/queries/stats";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/format";
import { CatCard } from "@/components/site/CatCard";
import { HeroArt } from "@/components/site/HeroArt";
import { SocialLinks } from "@/components/site/SocialLinks";
import { Money } from "@/components/site/Money";
import { PaymentMethods } from "@/components/site/PaymentMethods";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMeta(locale, "", { title: dict.seo.homeTitle, description: dict.seo.homeDescription, absoluteTitle: true });
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const [settings, stats, looking, urgent, partners] = await Promise.all([
    getSettings(),
    getHomeStats(),
    getHomeCats(9),
    getCatsWithActiveCampaign(3),
    db.partner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const heroText = t(settings.heroText, locale) || dict.home.heroText;
  const about = t(settings.aboutText, locale);
  const story = t(settings.malaStory, locale);

  const statItems = [
    { value: formatNumber(stats.rescued, locale), label: dict.home.statRescued },
    { value: formatNumber(stats.adopted, locale), label: dict.home.statAdopted },
    { value: formatNumber(stats.sterilized, locale), label: dict.home.statSterilized },
    { value: formatNumber(stats.inTreatment, locale), label: dict.home.statInTreatment },
  ];

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl md:grid-cols-[1.1fr_1fr] md:gap-10 md:px-4">
          <div className="px-4 pb-10 pt-10 md:px-0 md:py-20">
            <p className="eyebrow text-ink-soft">{dict.meta.tagline}</p>
            <h1 className="mt-6 font-display text-[2.6rem] uppercase !leading-[0.92] sm:text-6xl lg:text-7xl">
              {dict.home.heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">{heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/help`} className="rounded-[var(--radius-control)] bg-brick px-6 py-3.5 font-bold uppercase text-white hover:bg-brick-dark">
                {dict.home.heroCta}
              </Link>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-8">
        <Link
          href={`/${locale}/barich`}
          className="group flex flex-col gap-4 rounded-[var(--radius-card)] bg-ink p-6 text-milk sm:flex-row sm:items-center sm:justify-between md:p-8"
        >
          <div>
            <h2 className="font-display text-3xl md:text-4xl">{dict.home.barichTitle}</h2>
            <p className="mt-2 max-w-2xl opacity-90">{dict.home.barichText}</p>
          </div>
          <span className="shrink-0 font-bold uppercase text-milk group-hover:underline">{dict.home.barichLink} →</span>
        </Link>
      </section>

      {looking.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl md:text-4xl">{dict.home.lookingTitle}</h2>
            <Link href={`/${locale}/cats`} className="font-semibold text-brick hover:underline">
              {dict.home.seeAllCats} →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {looking.map((cat) => (
              <CatCard key={cat.id} cat={cat} locale={locale} dict={dict} />
            ))}
          </div>
        </section>
      )}

      {urgent.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <h2 className="font-display text-3xl md:text-4xl">{dict.home.urgentTitle}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {urgent.map((cat) => (
              <CatCard key={cat.id} cat={cat} locale={locale} dict={dict} />
            ))}
          </div>
        </section>
      )}

      {about && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <h2 className="font-display text-3xl md:text-4xl">{dict.home.whoTitle}</h2>
          <div className="prose-text mt-4 max-w-3xl whitespace-pre-line text-lg">{about}</div>
        </section>
      )}

      {settings.showStats && (
      <section className="mx-auto max-w-6xl px-4 py-8" aria-labelledby="stats">
        <h2 id="stats" className="sr-only">{dict.home.statsTitle}</h2>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {statItems.map((s) => (
            <div key={s.label} className="rounded-[var(--radius-card)] bg-paper p-4 ring-1 ring-line card-shadow">
              <dt className="text-xs font-bold uppercase tracking-wider text-ink-soft">{s.label}</dt>
              <dd className="mt-1 font-display text-4xl">{s.value}</dd>
            </div>
          ))}
          <div className="col-span-2 rounded-[var(--radius-card)] bg-paper p-4 ring-1 ring-line card-shadow md:col-span-1">
            <dt className="text-xs font-bold uppercase tracking-wider text-ink-soft">{dict.home.statRaised}</dt>
            <dd className="text-xl font-bold">
              <Money amount={stats.raisedRsd} locale={locale} eurRate={stats.eurRate} showEur={false} />
            </dd>
          </div>
          <div className="col-span-2 rounded-[var(--radius-card)] bg-paper p-4 ring-1 ring-line card-shadow md:col-span-1">
            <dt className="text-xs font-bold uppercase tracking-wider text-ink-soft">{dict.home.statSpent}</dt>
            <dd className="text-xl font-bold">
              <Money amount={stats.spentRsd} locale={locale} eurRate={stats.eurRate} showEur={false} />
            </dd>
          </div>
        </dl>
      </section>
      )}

      {story && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="rounded-[var(--radius-card)] bg-paper p-6 ring-1 ring-line card-shadow md:p-10">
            <h2 className="font-display text-3xl md:text-4xl">{dict.home.storyTitle}</h2>
            <div className="prose-text mt-4 max-w-3xl whitespace-pre-line text-lg">{story}</div>
          </div>
        </section>
      )}

      {settings.instagramUrl && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="rounded-[var(--radius-card)] bg-cream-deep p-6 md:p-8">
            <h2 className="font-display text-3xl md:text-4xl">{dict.home.instagramTitle}</h2>
            <SocialLinks settings={settings} locale={locale} labeled className="mt-5 gap-3" />
          </div>
        </section>
      )}

      {partners.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <h2 className="font-display text-3xl md:text-4xl">{dict.home.partnersTitle}</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((p) => (
              <li key={p.id} className="rounded-[var(--radius-card)] bg-paper p-5 ring-1 ring-line card-shadow">
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener" className="font-bold hover:text-brick">{p.name}</a>
                ) : (
                  <span className="font-bold">{p.name}</span>
                )}
                {t(p.description, locale) && <p className="mt-1 text-sm text-ink-soft">{t(p.description, locale)}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="donate" className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="font-display text-3xl md:text-4xl">{dict.help.donateTitle}</h2>
        <PaymentMethods locale={locale} dict={dict} />
      </section>
    </>
  );
}
