import { db } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/localized";
import { CopyButton } from "./CopyButton";

const digits = (s: string) => s.replace(/\D/g, "");

/**
 * Donation details as entered in the admin (taken from Taplink, decision 5.1).
 * `skipAccount` hides the method with that account number: on «Как помочь» the
 * IPS QR box already shows it. `compact` packs the cards in a tight 2×2 grid,
 * to sit beside the QR box on a wide screen.
 */
export async function PaymentMethods({ locale, dict, skipAccount, compact = false }: { locale: Locale; dict: Dictionary; skipAccount?: string; compact?: boolean }) {
  const all = await db.paymentMethod.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  const skip = skipAccount ? digits(skipAccount) : "";
  const methods = skip ? all.filter((m) => !m.value || digits(m.value) !== skip) : all;
  if (!methods.length) return null;
  return (
    <ul className={compact ? "grid gap-3 sm:grid-cols-2" : "mt-6 grid gap-4 md:grid-cols-2"}>
      {methods.map((m) => {
        const instructions = t(m.instructions, locale);
        return (
          <li key={m.id} className={`rounded-[var(--radius-card)] bg-paper ring-1 ring-line card-shadow ${compact ? "px-4 py-3" : "p-5"}`}>
            <div className="flex items-start justify-between gap-3">
              <h3 className={compact ? "font-bold" : "text-lg font-bold"}>{t(m.title, locale)}</h3>
              {m.currencyNote && <span className="rounded-md bg-milk px-3 py-1 text-xs font-semibold">{m.currencyNote}</span>}
            </div>
            {m.value && (
              <div className={`flex flex-wrap items-center ${compact ? "mt-2 gap-2" : "mt-3 gap-3"}`}>
                <code className={`select-all break-all rounded-lg bg-milk ${compact ? "px-2.5 py-1 text-sm" : "px-3 py-2 text-[15px]"}`}>{m.value}</code>
                <CopyButton value={m.value} label={dict.help.copy} copiedLabel={dict.help.copied} track={t(m.title, "ru")} />
              </div>
            )}
            {/* Link methods (PayPal) use the second accent, so they stand apart from the main «Помочь» buttons. */}
            {m.url && (
              <a href={m.url} target="_blank" rel="noopener" data-track="outbound" data-track-label={t(m.title, "ru")} className={`${compact ? "mt-2 py-1.5" : "mt-3 py-2"} inline-block rounded-[var(--radius-control)] bg-orange px-4 text-sm font-semibold text-white hover:bg-[color-mix(in_oklab,var(--color-orange)_80%,black)]`}>
                {dict.help.open} →
              </a>
            )}
            {instructions && <p className={`whitespace-pre-line text-sm text-ink-soft ${compact ? "mt-2" : "mt-3"}`}>{instructions}</p>}
          </li>
        );
      })}
    </ul>
  );
}
