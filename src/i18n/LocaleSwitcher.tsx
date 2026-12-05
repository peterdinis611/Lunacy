"use client"

import { LOCALES, LOCALE_LABELS, LOCALE_NAMES } from "./config"
import { useI18n } from "./I18nProvider"

export function LocaleSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale, dict } = useI18n()

  return (
    <div
      className={["locale-switch", className].filter(Boolean).join(" ")}
      role="group"
      aria-label={dict.locale.label}
    >
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          title={LOCALE_NAMES[code]}
          aria-pressed={locale === code}
          onClick={() => setLocale(code)}
          className={locale === code ? "is-on" : undefined}
        >
          {LOCALE_LABELS[code]}
        </button>
      ))}
    </div>
  )
}
