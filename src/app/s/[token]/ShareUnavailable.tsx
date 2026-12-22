"use client"

import Link from "next/link"
import { BrandLockup } from "@/components/brand/BrandMark"
import { LocaleSwitcher, useI18n } from "@/i18n"
import { SITE_NAME } from "@/lib/site"

export function ShareUnavailable({ embed }: { embed: boolean }) {
  const { dict } = useI18n()
  const copy = dict.share
  const backHome = copy.backHome.replace("{site}", SITE_NAME)

  return (
    <div className={["share-void", embed ? "is-embed" : ""].join(" ")}>
      <div className="preload-atmosphere" aria-hidden />
      <div className="share-void-grid" aria-hidden />

      {!embed && (
        <header className="share-void-bar">
          <Link href="/" className="share-void-brand">
            <BrandLockup size="sm" />
          </Link>
          <LocaleSwitcher />
        </header>
      )}

      <main className="share-void-stage">
        <figure className="share-void-board" aria-hidden>
          <span className="share-void-crop is-tl" />
          <span className="share-void-crop is-tr" />
          <span className="share-void-crop is-bl" />
          <span className="share-void-crop is-br" />
          <figcaption className="share-void-board-meta">
            <span>{copy.boardMeta}</span>
            <span>{copy.status}</span>
          </figcaption>
          <div className="share-void-canvas">
            <span className="share-void-scan" />
            <svg
              className="share-void-glyph"
              viewBox="0 0 120 72"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M46 22H34a14 14 0 0 0 0 28h12"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M36 36h16"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M74 22h12a14 14 0 0 1 0 28H74"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M84 36H68"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M28 58 92 14"
                stroke="var(--accent)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </figure>

        <div className="share-void-copy">
          <p className="share-void-kicker">{copy.kicker}</p>
          <h1>{copy.title}</h1>
          <p className="share-void-body">{copy.body}</p>
          {!embed && (
            <div className="share-void-actions">
              <Link href="/" className="share-void-primary">
                {backHome}
              </Link>
              <Link href="/workspace" className="share-void-ghost">
                {copy.openWorkspace}
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
