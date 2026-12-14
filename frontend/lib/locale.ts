/**
 * Locale constants and validation. Edge-safe (no Node/Prisma).
 * Use from middleware. For getTranslations etc. use @/lib/i18n.
 *
 * LV and EN are the live shop languages. FI, ET, PL and DE can be added by
 * extending this union and LOCALES, adding locales/{code}.json, and a label
 * in STORE_LANGUAGE_CATALOG. The country picker lists LOCALES only.
 */
export type Locale = "lv" | "en";

export const LOCALES: Locale[] = ["lv", "en"];

export const DEFAULT_LOCALE: Locale =
  (process.env.NEXT_PUBLIC_DEFAULT_LOCALE as Locale) || "lv";

export function isValidLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
