import Link from "next/link";
import type { CatCardData } from "@/lib/queries/cats";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/localized";
import { formatAge, formatRsd } from "@/lib/format";
import { photoUrl } from "@/lib/media-url";
import { Progress } from "./Progress";
import { SexIcon } from "./SexIcon";
import { BARICH_FLAG } from "@/lib/barich";
import { StatusBadge } from "./StatusBadge";
import { AdminCatEdit } from "./AdminCatEdit";

export function CatCard({ cat, locale, dict }: { cat: CatCardData; locale: Locale; dict: Dictionary }) {
  const name = t(cat.name, locale, cat.originalLocale);
  const summary = t(cat.summary, locale, cat.originalLocale);
  const age = formatAge(cat.birthDate, dict);
  const camp = cat.activeCampaign;
  const barich = cat.flags.find((f) => f.flag.key === BARICH_FLAG && f.flag.isPublic);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-paper ring-1 ring-line card-shadow transition hover:-translate-y-0.5 hover:ring-ink">
      {/* The whole card opens the cat; the name stays the link's accessible text. */}
      <Link href={`/${locale}/cats/${cat.slug}`} aria-label={name} className="absolute inset-0 z-10" />
      <AdminCatEdit catId={cat.id} variant="card" />
      {/* Covers are shot vertical (3:4), so the card keeps that shape instead of cropping them flat. */}
      <div className="olive-dot relative aspect-[3/4]">
        {cat.cover?.storageKey ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl(cat.cover.storageKey, 480)}
            srcSet={`${photoUrl(cat.cover.storageKey, 480)} 480w, ${photoUrl(cat.cover.storageKey, 1200)} 1200w`}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            alt={t(cat.cover.alt, locale) || name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          // No photo yet: the brand cat on Olive Dot instead of an empty box.
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/brand/cat-black.webp" alt="" aria-hidden loading="lazy" className="absolute inset-x-0 bottom-0 mx-auto w-[92%] opacity-90" />
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <StatusBadge status={cat.status} sex={cat.sex} locale={locale} />
          {barich && <BarichBadge label={t(barich.flag.label, locale)} />}
        </div>
        <h3 className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-12 font-display text-3xl text-white">
          {name}
        </h3>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="flex items-center gap-1.5 text-sm text-ink-soft">
          {cat.sex === "FEMALE" || cat.sex === "MALE" ? (
            <SexIcon sex={cat.sex} label={cat.sex === "FEMALE" ? dict.cats.female : dict.cats.male} />
          ) : null}
          {age && <span>{age}</span>}
        </p>
        {summary && <p className="line-clamp-2 text-[15px]">{summary}</p>}
        {camp && (
          <div className="mt-auto space-y-1.5 pt-1">
            <Progress value={camp.raisedRsd} target={camp.targetRsd} label={dict.cat.fundraiser} />
            <div className="flex justify-between text-sm">
              <span className="font-semibold text-brick">{formatRsd(camp.raisedRsd, locale)}</span>
              {camp.raisedRsd >= camp.targetRsd ? (
                <span className="font-semibold text-sage">✓ {dict.cats.goalReached}</span>
              ) : (
                <span className="text-ink-soft">
                  {dict.cats.of} {formatRsd(camp.targetRsd, locale)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

/** "Barič cats": the cats rescued after the Prva iskra explosions. */
export function BarichBadge({ label, className = "" }: { label: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-1 text-xs font-semibold text-milk shadow-sm ${className}`}>
      <span aria-hidden>✦</span>
      {label}
    </span>
  );
}
