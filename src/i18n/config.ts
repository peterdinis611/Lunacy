export const LOCALES = ["sk", "en", "cs"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "sk"
export const LOCALE_COOKIE = "lunacy_locale"

export const LOCALE_LABELS: Record<Locale, string> = {
  sk: "SK",
  en: "EN",
  cs: "CS",
}

export const LOCALE_NAMES: Record<Locale, string> = {
  sk: "Slovenčina",
  en: "English",
  cs: "Čeština",
}

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value)
}
