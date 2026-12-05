"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent, type MouseEvent } from "react"
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  LogOut,
} from "lucide-react"
import { useAuthActions } from "@convex-dev/auth/react"
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import { BRAND_ACCENT, BRAND_PREFIX, SITE_NAME } from "@/lib/site"
import {
  LocaleSwitcher,
  displayUserName,
  useI18n,
  type Dictionary,
} from "@/i18n"

type AuthMode = "login" | "register"

function scorePassword(
  value: string,
  dict: Dictionary["auth"],
): {
  level: 0 | 1 | 2 | 3 | 4
  label: string
  tone: "is-weak" | "is-mid" | "is-strong"
} {
  if (!value) return { level: 0, label: dict.strengthEmpty, tone: "is-weak" }
  let score = 0
  if (value.length >= 8) score += 1
  if (value.length >= 12) score += 1
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1
  const level = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4
  if (level <= 1) return { level, label: dict.strengthWeak, tone: "is-weak" }
  if (level === 2) return { level, label: dict.strengthBasic, tone: "is-mid" }
  if (level === 3) return { level, label: dict.strengthGood, tone: "is-mid" }
  return { level, label: dict.strengthStrong, tone: "is-strong" }
}

function authErrorMessage(
  userError: { error: string; [key: string]: unknown },
  dict: Dictionary["auth"],
) {
  const key = userError.error as keyof Dictionary["auth"]["errors"]
  const template = dict.errors[key]
  if (!template) return dict.errorGeneric
  if (key === "PASSWORD_TOO_SHORT") {
    return template.replace("{n}", String(userError.minimumLength ?? 8))
  }
  if (key === "RATE_LIMITED") {
    return template.replace(
      "{n}",
      String(Math.ceil(Number(userError.retryAfterMs ?? 1000) / 1000)),
    )
  }
  return template
}

export function AuthView({ mode }: { mode: AuthMode }) {
  const { dict } = useI18n()
  const t = dict.auth
  const router = useRouter()
  const { isAuthenticated, isLoading } = useConvexAuth()
  const { signOut } = useAuthActions()
  const me = useQuery(api.users.me)
  const setNameMutation = useMutation(api.users.setName)
  const { signUp, pending: signUpPending } = useSignUpWithUsernamePassword(api.auth)
  const { signIn, pending: signInPending } = useSignInWithUsernamePassword(api.auth)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [coords, setCoords] = useState({ x: 142, y: 96 })

  const isRegister = mode === "register"
  const pending = signUpPending || signInPending
  const strength = scorePassword(password, t)
  const userLabel = displayUserName(me?.name, me?.username)

  const specimenLabel = isRegister
    ? name.trim() || t.specimenRegister
    : email.trim().split("@")[0] || userLabel || t.specimenLogin

  function handleStageMove(event: MouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 720)
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 480)
    setCoords({ x: Math.max(0, Math.min(720, x)), y: Math.max(0, Math.min(480, y)) })
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const username = email.trim().toLowerCase()
    if (!username.includes("@")) {
      setError(t.errorInvalidEmail)
      return
    }

    if (isRegister && password !== confirm) {
      setError(t.errorPasswordsMismatch)
      return
    }

    try {
      if (isRegister) {
        const result = await signUp({ username, password })
        if (result.status !== "complete") {
          setError(authErrorMessage(result.userError, t))
          return
        }
        const cleanName = name.trim()
        const fallbackFromEmail = username.split("@")[0]?.trim() ?? ""
        const profileName =
          cleanName.length >= 2
            ? cleanName
            : fallbackFromEmail.length >= 2
              ? fallbackFromEmail
              : ""
        if (profileName) {
          try {
            await setNameMutation({ name: profileName })
          } catch {
            // Profile name is best-effort after account creation.
          }
        }
      } else {
        const result = await signIn({ username, password })
        if (result.status !== "complete") {
          setError(authErrorMessage(result.userError, t))
          return
        }
      }
      router.push("/workspace")
    } catch (cause) {
      console.error(cause)
      setError(t.errorGeneric)
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-topbar">
        <Link className="auth-wordmark" href="/">
          <i className="auth-mark-box" aria-hidden="true" />
          <span className="auth-wordmark-text">
            {BRAND_PREFIX}
            <em>{BRAND_ACCENT}</em>
          </span>
        </Link>
        <nav className="auth-top-nav" aria-label={t.navAria}>
          <LocaleSwitcher className="auth-locale" />
          <Link className="auth-top-link auth-top-link-hide-sm" href="/">
            {t.home}
          </Link>
          <Link
            className="auth-top-link auth-top-link-primary"
            href="/workspace"
          >
            {t.workspace}
            <ArrowRight className="size-3.5" />
          </Link>
        </nav>
      </header>

      <main className="auth-split">
        <section
          className="auth-stage"
          onMouseMove={handleStageMove}
          aria-label={t.stageAria}
        >
          <div>
            <span className="auth-kicker">
              <i className="auth-kicker-dot" aria-hidden="true" />
              {isRegister ? t.kickerRegister : t.kickerLogin}
            </span>
            <h1 className="auth-headline">
              {isRegister ? (
                <>
                  <span className="auth-headline-line">
                    <span style={{ ["--i" as string]: 0 }}>{t.headlineRegister1}</span>
                  </span>
                  <span className="auth-headline-line">
                    <span style={{ ["--i" as string]: 1 }}>{t.headlineRegister2}</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="auth-headline-line">
                    <span style={{ ["--i" as string]: 0 }}>{t.headlineLogin1}</span>
                  </span>
                  <span className="auth-headline-line">
                    <span style={{ ["--i" as string]: 1 }}>{t.headlineLogin2}</span>
                  </span>
                </>
              )}
            </h1>
            <p className="auth-lead">
              {isRegister ? t.leadRegister : t.leadLogin}
            </p>
          </div>

          <div className="auth-board-wrap">
            <span className="auth-handle auth-handle-tl" aria-hidden="true" />
            <span className="auth-handle auth-handle-tr" aria-hidden="true" />
            <span className="auth-handle auth-handle-bl" aria-hidden="true" />
            <span className="auth-handle auth-handle-br" aria-hidden="true" />

            <div className="auth-board-head">
              <span>{t.boardMeta}</span>
              <span>{t.boardSync}</span>
            </div>

            <svg
              className="auth-board-svg"
              viewBox="0 0 720 450"
              role="img"
              aria-label={t.boardAria.replace("{name}", specimenLabel)}
            >
              <defs>
                <pattern
                  id="auth-mini-grid"
                  width="36"
                  height="36"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 36 0 L 0 0 0 36"
                    fill="none"
                    stroke="#12121614"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="720" height="450" fill="#f4f4f7" />
              <rect width="720" height="450" fill="url(#auth-mini-grid)" />
              <rect
                x="64"
                y="62"
                width="290"
                height="168"
                fill={isRegister ? "#121216" : "#ff3270"}
              />
              {isRegister ? (
                <rect x="86" y="84" width="120" height="14" fill="#ff3270" />
              ) : null}
              <circle
                cx="530"
                cy="146"
                r="76"
                fill={isRegister ? "#ff3270" : "#31efb8"}
              />
              <circle
                cx="530"
                cy="146"
                r="26"
                fill={isRegister ? "#31efb8" : "#121216"}
              />
              <rect
                x="60"
                y="264"
                width="600"
                height="112"
                fill="none"
                stroke="#ff3270"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <text
                x="78"
                y="334"
                fill="#121216"
                fontSize="48"
                fontWeight="700"
                letterSpacing="-2"
                fontFamily="var(--font-outfit), sans-serif"
              >
                {specimenLabel.slice(0, 20)}
              </text>
              <text
                x="78"
                y="362"
                fill="#5c5c69"
                fontSize="16"
                fontFamily="var(--font-plex), monospace"
              >
                {isRegister ? t.statusRegister : t.statusLogin}
              </text>
            </svg>
          </div>

          <div className="auth-stage-foot">
            <span>{t.stageFoot}</span>
            <span className="auth-coords">
              X: {String(coords.x).padStart(3, "0")} &nbsp; Y:{" "}
              {String(coords.y).padStart(3, "0")}
            </span>
          </div>
        </section>

        <section className="auth-form-col">
          <div className="auth-form-shell">
            <div className="auth-mode-tabs" role="navigation" aria-label={t.modeAria}>
              <Link
                href="/login"
                className="auth-mode-tab"
                aria-current={!isRegister ? "page" : undefined}
              >
                {t.loginTab}
              </Link>
              <Link
                href="/register"
                className="auth-mode-tab"
                aria-current={isRegister ? "page" : undefined}
              >
                {t.registerTab}
              </Link>
            </div>

            {!isLoading && isAuthenticated && me ? (
              <div className="auth-session-box">
                <div className="auth-session-row">
                  <div>
                    <p className="auth-session-tag">{t.sessionActive}</p>
                    <p className="auth-session-name">
                      {userLabel} ({me.username})
                    </p>
                  </div>
                </div>
                <div className="auth-session-actions">
                  <Link href="/workspace" className="auth-session-go">
                    {t.continueWorkspace}
                    <ArrowRight className="size-3.5" />
                  </Link>
                  <button
                    type="button"
                    className="auth-session-out"
                    onClick={async () => {
                      await signOut()
                      router.refresh()
                    }}
                  >
                    <LogOut className="size-3.5" />
                    {t.signOut}
                  </button>
                </div>
              </div>
            ) : null}

            <h2 className="auth-form-title">
              {isRegister
                ? t.titleRegister
                : t.titleLogin.replace("{site}", SITE_NAME)}
            </h2>
            <p className="auth-form-sub">
              {isRegister
                ? t.subRegister
                : t.subLogin.replace("{site}", SITE_NAME)}
            </p>

            <form className="auth-form" onSubmit={onSubmit} noValidate>
              {isRegister ? (
                <div className="auth-field">
                  <div className="auth-label-row">
                    <label className="auth-label" htmlFor="auth-name">
                      {t.nameLabel}
                    </label>
                    <span className="auth-label-hint">{t.nameHint}</span>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      placeholder={t.namePlaceholder}
                      className="auth-input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>
              ) : null}

              <div className="auth-field">
                <div className="auth-label-row">
                  <label className="auth-label" htmlFor="auth-email">
                    {t.emailLabel}
                  </label>
                </div>
                <div className="auth-input-wrap">
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                    placeholder={t.emailPlaceholder}
                    className="auth-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label className="auth-label" htmlFor="auth-password">
                    {t.passwordLabel}
                  </label>
                  {isRegister ? (
                    <span className="auth-label-hint">{t.passwordHint}</span>
                  ) : null}
                </div>
                <div className="auth-input-wrap">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required
                    placeholder="••••••••"
                    className="auth-input auth-input-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="auth-eye"
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>

                {isRegister ? (
                  <>
                    <div className="auth-strength" aria-hidden="true">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={
                            step <= strength.level
                              ? `auth-strength-bar ${strength.tone}`
                              : "auth-strength-bar"
                          }
                        />
                      ))}
                    </div>
                    <div className="auth-strength-meta">
                      <span>{t.strengthLabel}</span>
                      <span>{strength.label}</span>
                    </div>
                  </>
                ) : null}
              </div>

              {isRegister ? (
                <div className="auth-field">
                  <div className="auth-label-row">
                    <label className="auth-label" htmlFor="auth-confirm">
                      {t.confirmLabel}
                    </label>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      id="auth-confirm"
                      name="confirm"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      placeholder="••••••••"
                      className="auth-input"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                    />
                  </div>
                </div>
              ) : null}

              {error ? (
                <div className="auth-error" role="alert">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                className="auth-submit"
                disabled={pending || isLoading}
              >
                <span>
                  {pending
                    ? isRegister
                      ? t.pendingRegister
                      : t.pendingLogin
                    : isRegister
                      ? t.submitRegister
                      : t.submitLogin}
                </span>
                <ArrowRight className="size-5" />
              </button>
            </form>

            <p className="auth-local-note">{t.note}</p>
          </div>
        </section>
      </main>
    </div>
  )
}
