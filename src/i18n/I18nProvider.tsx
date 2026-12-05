"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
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

type I18nContextValue = {
  locale: Locale
  dict: Dictionary
  setLocale: (locale: Locale) => void
}

const I18nContext = createContext<I18nContextValue | null>(null)

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE
  try {
    const fromStorage = window.localStorage.getItem(LOCALE_COOKIE)
    if (isLocale(fromStorage)) return fromStorage
  } catch {
    /* ignore */
  }
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${LOCALE_COOKIE}=`))
    ?.split("=")[1]
  if (isLocale(match)) return match
  const nav = navigator.language.slice(0, 2).toLowerCase()
  if (isLocale(nav)) return nav
  return DEFAULT_LOCALE
}

function persistLocale(locale: Locale) {
  try {
    window.localStorage.setItem(LOCALE_COOKIE, locale)
  } catch {
    /* ignore */
  }
  document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=31536000;samesite=lax`
  document.documentElement.lang = locale
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const next = readStoredLocale()
    setLocaleState(next)
    document.documentElement.lang = next
    setReady(true)
  }, [])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    persistLocale(next)
  }, [])

  const value = useMemo(
    () => ({
      locale,
      dict: DICTS[locale],
      setLocale,
    }),
    [locale, setLocale],
  )

  return (
    <I18nContext.Provider value={value}>
      <div data-locale={locale} data-i18n-ready={ready ? "true" : "false"}>
        {children}
      </div>
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error("useI18n must be used within I18nProvider")
  return ctx
}
