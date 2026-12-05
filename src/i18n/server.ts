import { cookies } from "next/headers"
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isLocale,
  type Locale,
} from "./config"
import type { Dictionary } from "./types"
import sk from "./dictionaries/sk"
import en from "./dictionaries/en"
import cs from "./dictionaries/cs"

const DICTS: Record<Locale, Dictionary> = { sk, en, cs }

export const OG_LOCALE: Record<Locale, string> = {
  sk: "sk_SK",
  en: "en_US",
  cs: "cs_CZ",
}

export function getDictionaryFor(locale: Locale): Dictionary {
  return DICTS[locale]
}

export async function getRequestLocale(): Promise<Locale> {
  const jar = await cookies()
  const raw = jar.get(LOCALE_COOKIE)?.value
  return isLocale(raw) ? raw : DEFAULT_LOCALE
}

export async function getRequestDictionary() {
  const locale = await getRequestLocale()
  return { locale, dict: DICTS[locale] }
}
