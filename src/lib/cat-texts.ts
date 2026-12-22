import "server-only";
import { translateFromRussian } from "./ai/translate";
import { planTranslations, type AutoKey } from "./ai/translation-plan";
import { asLocalized, type LocalizedText } from "./i18n/localized";

export const catTextFields = ["name", "summary", "story", "character", "health", "specialNeeds", "adoptionTerms"] as const;

/**
 * Fills English and Serbian machine drafts for the submitted cat texts (admins
 * write in Russian). Mutates `texts` and returns the new list of auto-translated
 * values, plus a note when the translation failed and only Russian was saved.
 */
export async function translateCatTexts(
  texts: Record<string, LocalizedText>,
  before: Record<string, unknown> | null,
  force = false,
): Promise<{ autoTranslated: string[]; note: string | null }> {
  const plan = planTranslations({
    submitted: texts,
    before: before ? Object.fromEntries(catTextFields.map((f) => [f, asLocalized(before[f])])) : null,
    beforeAuto: before?.autoTranslated as string[] | undefined,
    force,
  });
  const autoTranslated = new Set<string>(plan.keepAuto);
  let note: string | null = null;
  if (Object.keys(plan.sources).length) {
    const result = await translateFromRussian(plan.sources);
    if (result.ok) {
      for (const [field, locales] of Object.entries(plan.targets)) {
        for (const l of locales) {
          const v = result.values[l][field];
          if (!v) continue;
          texts[field] = { ...texts[field], [l]: v };
          autoTranslated.add(`${field}.${l}` satisfies AutoKey);
        }
      }
    } else {
      note = `Сохранено без перевода: ${result.reason}. На сайте пока будет русский текст.`;
    }
  }
  return { autoTranslated: [...autoTranslated], note };
}
