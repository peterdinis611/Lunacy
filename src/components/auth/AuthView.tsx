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
  tone: "weak" | "mid" | "strong"
} {
  if (!value) return { level: 0, label: dict.strengthEmpty, tone: "weak" }
  let score = 0
  if (value.length >= 8) score += 1
  if (value.length >= 12) score += 1
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1
  const level = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4
  if (level <= 1) return { level, label: dict.strengthWeak, tone: "weak" }
  if (level === 2) return { level, label: dict.strengthBasic, tone: "mid" }
  if (level === 3) return { level, label: dict.strengthGood, tone: "mid" }
  return { level, label: dict.strengthStrong, tone: "strong" }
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

const strengthBarTone = {
  weak: "bg-[var(--warn)]",
  mid: "bg-[var(--accent)]",
  strong: "bg-[var(--accent-2)]",
} as const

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
    <div className="auth-page relative isolate flex min-h-svh flex-col bg-[#121216] font-[family-name:var(--font-outfit)] text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
      <header className="flex items-center justify-between gap-4 border-b border-[var(--line)] bg-[color-mix(in_srgb,#121216_92%,transparent)] px-4 py-3.5 sm:px-6 sm:py-[18px]">
        <Link
          className="inline-flex items-center gap-2.5 text-[19px] font-bold tracking-[-0.03em] text-[var(--fg)] no-underline"
          href="/"
        >
          <i
            className="relative grid size-[22px] place-items-center border-[1.5px] border-[var(--fg)] after:block after:size-2 after:bg-[var(--accent)]"
            aria-hidden="true"
          />
          <span>
            {BRAND_PREFIX}
            <em className="not-italic text-[var(--accent)]">{BRAND_ACCENT}</em>
          </span>
        </Link>
        <nav className="flex items-center gap-2.5" aria-label={t.navAria}>
          <LocaleSwitcher />
          <Link
            className="hidden min-h-10 items-center gap-1.5 border border-transparent px-3 text-sm font-medium text-[var(--muted)] no-underline transition hover:bg-[var(--panel-2)] hover:text-[var(--fg)] sm:inline-flex"
            href="/"
          >
            {t.home}
          </Link>
          <Link
            className="inline-flex min-h-10 items-center gap-1.5 border border-[var(--line-strong)] px-3 text-sm font-medium text-[var(--fg)] no-underline transition hover:border-[var(--accent)]"
            href="/workspace"
          >
            {t.workspace}
            <ArrowRight className="size-3.5" />
          </Link>
        </nav>
      </header>

      <main className="grid flex-1 grid-cols-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <section
          className="auth-stage-grid relative order-2 flex flex-col justify-between gap-5 overflow-hidden p-7 md:order-none md:gap-6 md:border-r md:border-[var(--line)] md:p-[clamp(24px,3.2vw,44px)]"
          onMouseMove={handleStageMove}
          aria-label={t.stageAria}
        >
          <div>
            <span className="inline-flex items-center gap-2.5 font-[family-name:var(--font-plex)] text-[11px] font-semibold tracking-[0.16em] text-[var(--accent-2)] uppercase">
              <i className="size-[7px] bg-[var(--accent-2)]" aria-hidden="true" />
              {isRegister ? t.kickerRegister : t.kickerLogin}
            </span>
            <h1 className="mt-3.5 max-w-[11ch] text-[clamp(34px,9vw,52px)] font-bold tracking-[-0.045em] text-[var(--fg)] md:text-[clamp(40px,5vw,72px)] md:leading-[0.94]">
              {isRegister ? (
                <>
                  <span className="auth-headline-line block overflow-hidden pb-[0.08em]">
                    <span style={{ ["--i" as string]: 0 }}>{t.headlineRegister1}</span>
                  </span>
                  <span className="auth-headline-line block overflow-hidden pb-[0.08em]">
                    <span style={{ ["--i" as string]: 1 }}>{t.headlineRegister2}</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="auth-headline-line block overflow-hidden pb-[0.08em]">
                    <span style={{ ["--i" as string]: 0 }}>{t.headlineLogin1}</span>
                  </span>
                  <span className="auth-headline-line block overflow-hidden pb-[0.08em]">
                    <span style={{ ["--i" as string]: 1 }}>{t.headlineLogin2}</span>
                  </span>
                </>
              )}
            </h1>
            <p className="mt-[18px] max-w-[40ch] text-[17px] leading-normal text-[var(--muted)]">
              {isRegister ? t.leadRegister : t.leadLogin}
            </p>
          </div>

          <div className="auth-board-wrap relative w-full max-w-[520px] border border-dashed border-[color-mix(in_srgb,var(--accent)_65%,var(--line-strong))] bg-[color-mix(in_srgb,#121216_72%,transparent)] p-4 md:max-w-none lg:max-w-[520px]">
            <span className="absolute -top-[5px] -left-[5px] size-[9px] border-[1.5px] border-[#121216] bg-[var(--fg)]" aria-hidden="true" />
            <span className="absolute -top-[5px] -right-[5px] size-[9px] border-[1.5px] border-[#121216] bg-[var(--fg)]" aria-hidden="true" />
            <span className="absolute -bottom-[5px] -left-[5px] size-[9px] border-[1.5px] border-[#121216] bg-[var(--fg)]" aria-hidden="true" />
            <span className="absolute -right-[5px] -bottom-[5px] size-[9px] border-[1.5px] border-[#121216] bg-[var(--fg)]" aria-hidden="true" />

            <div className="mb-2.5 flex items-center justify-between gap-3 font-[family-name:var(--font-plex)] text-[11px] text-[var(--muted)]">
              <span>{t.boardMeta}</span>
              <span>{t.boardSync}</span>
            </div>

            <svg
              className="block aspect-[16/10] w-full border border-[var(--line)] bg-[#f4f4f7]"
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4 font-[family-name:var(--font-plex)] text-[11px] tracking-[0.06em] text-[var(--muted)]">
            <span>{t.stageFoot}</span>
            <span className="font-variant-numeric tabular-nums text-[var(--fg)]">
              X: {String(coords.x).padStart(3, "0")} &nbsp; Y:{" "}
              {String(coords.y).padStart(3, "0")}
            </span>
          </div>
        </section>

        <section className="order-1 flex flex-col justify-center border-b border-[var(--line)] bg-[var(--panel)] px-5 py-7 md:order-none md:border-b-0 md:p-[clamp(24px,3.5vw,48px)]">
          <div className="auth-form-shell mx-auto w-full max-w-[440px]">
            <div
              className="mb-7 grid grid-cols-2 border border-[var(--line)] bg-[#121216]"
              role="navigation"
              aria-label={t.modeAria}
            >
              <Link
                href="/login"
                aria-current={!isRegister ? "page" : undefined}
                className={[
                  "flex min-h-[46px] items-center justify-center border-b-2 text-[15px] font-semibold no-underline transition",
                  !isRegister
                    ? "border-[var(--accent)] bg-[var(--panel-2)] text-[var(--fg)]"
                    : "border-transparent text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]",
                ].join(" ")}
              >
                {t.loginTab}
              </Link>
              <Link
                href="/register"
                aria-current={isRegister ? "page" : undefined}
                className={[
                  "flex min-h-[46px] items-center justify-center border-b-2 text-[15px] font-semibold no-underline transition",
                  isRegister
                    ? "border-[var(--accent)] bg-[var(--panel-2)] text-[var(--fg)]"
                    : "border-transparent text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]",
                ].join(" ")}
              >
                {t.registerTab}
              </Link>
            </div>

            {!isLoading && isAuthenticated && me ? (
              <div className="mb-[22px] flex flex-col gap-3 border border-[color-mix(in_srgb,var(--accent-2)_48%,var(--line))] bg-[color-mix(in_srgb,var(--accent-2)_8%,#121216)] px-4 py-3.5">
                <div>
                  <p className="font-[family-name:var(--font-plex)] text-[11px] tracking-[0.12em] text-[var(--accent-2)] uppercase">
                    {t.sessionActive}
                  </p>
                  <p className="text-[15px] font-semibold text-[var(--fg)]">
                    {userLabel} ({me.username})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/workspace"
                    className="inline-flex min-h-9 items-center gap-1.5 bg-[var(--accent-2)] px-3 text-[13px] font-bold text-[#121216] no-underline"
                  >
                    {t.continueWorkspace}
                    <ArrowRight className="size-3.5" />
                  </Link>
                  <button
                    type="button"
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 border border-[var(--line-strong)] bg-transparent px-3 text-[13px] font-medium text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--fg)]"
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

            <h2 className="m-0 text-[28px] leading-tight font-bold tracking-[-0.03em]">
              {isRegister
                ? t.titleRegister
                : t.titleLogin.replace("{site}", SITE_NAME)}
            </h2>
            <p className="mt-2 mb-6 text-[15px] leading-snug text-[var(--muted)]">
              {isRegister
                ? t.subRegister
                : t.subLogin.replace("{site}", SITE_NAME)}
            </p>

            <form className="flex flex-col gap-[18px]" onSubmit={onSubmit} noValidate>
              {isRegister ? (
                <div className="flex flex-col gap-[7px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <label className="text-sm font-semibold text-[var(--fg)]" htmlFor="auth-name">
                      {t.nameLabel}
                    </label>
                    <span className="font-[family-name:var(--font-plex)] text-[11px] text-[var(--muted)]">
                      {t.nameHint}
                    </span>
                  </div>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder={t.namePlaceholder}
                    className="min-h-12 w-full rounded-none border border-[var(--line-strong)] bg-[#121216] px-3.5 text-[15px] text-[var(--fg)] outline-none transition placeholder:text-[#6b6b7a] hover:border-[#545466] focus:border-[var(--accent)] focus:bg-[#101015]"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              ) : null}

              <div className="flex flex-col gap-[7px]">
                <label className="text-sm font-semibold text-[var(--fg)]" htmlFor="auth-email">
                  {t.emailLabel}
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder={t.emailPlaceholder}
                  className="min-h-12 w-full rounded-none border border-[var(--line-strong)] bg-[#121216] px-3.5 text-[15px] text-[var(--fg)] outline-none transition placeholder:text-[#6b6b7a] hover:border-[#545466] focus:border-[var(--accent)] focus:bg-[#101015]"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-[7px]">
                <div className="flex items-baseline justify-between gap-3">
                  <label className="text-sm font-semibold text-[var(--fg)]" htmlFor="auth-password">
                    {t.passwordLabel}
                  </label>
                  {isRegister ? (
                    <span className="font-[family-name:var(--font-plex)] text-[11px] text-[var(--muted)]">
                      {t.passwordHint}
                    </span>
                  ) : null}
                </div>
                <div className="relative flex items-center">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required
                    placeholder="••••••••"
                    className="min-h-12 w-full rounded-none border border-[var(--line-strong)] bg-[#121216] py-0 pr-12 pl-3.5 text-[15px] text-[var(--fg)] outline-none transition placeholder:text-[#6b6b7a] hover:border-[#545466] focus:border-[var(--accent)] focus:bg-[#101015]"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-1 grid size-10 cursor-pointer place-items-center border-0 bg-transparent text-[var(--muted)] transition hover:text-[var(--fg)]"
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
                    <div className="mt-0.5 grid grid-cols-4 gap-1" aria-hidden="true">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={[
                            "h-1 transition-colors",
                            step <= strength.level
                              ? strengthBarTone[strength.tone]
                              : "bg-[var(--line)]",
                          ].join(" ")}
                        />
                      ))}
                    </div>
                    <div className="flex justify-between font-[family-name:var(--font-plex)] text-[11px] text-[var(--muted)]">
                      <span>{t.strengthLabel}</span>
                      <span>{strength.label}</span>
                    </div>
                  </>
                ) : null}
              </div>

              {isRegister ? (
                <div className="flex flex-col gap-[7px]">
                  <label className="text-sm font-semibold text-[var(--fg)]" htmlFor="auth-confirm">
                    {t.confirmLabel}
                  </label>
                  <input
                    id="auth-confirm"
                    name="confirm"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    placeholder="••••••••"
                    className="min-h-12 w-full rounded-none border border-[var(--line-strong)] bg-[#121216] px-3.5 text-[15px] text-[var(--fg)] outline-none transition placeholder:text-[#6b6b7a] hover:border-[#545466] focus:border-[var(--accent)] focus:bg-[#101015]"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
              ) : null}

              {error ? (
                <div
                  className="flex items-start gap-2.5 border border-[color-mix(in_srgb,var(--accent)_70%,transparent)] bg-[color-mix(in_srgb,var(--accent)_12%,#121216)] px-3.5 py-3 text-sm leading-snug text-[var(--fg)]"
                  role="alert"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={pending || isLoading}
                className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-between rounded-none border-0 bg-[var(--accent)] px-[18px] text-base font-bold tracking-[-0.01em] text-[#121216] transition hover:bg-[#ff4b82] active:translate-y-px disabled:cursor-wait disabled:opacity-60"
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

            <p className="mt-[18px] font-[family-name:var(--font-plex)] text-[11px] leading-relaxed text-[#7c7c8d]">
              {t.note}
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
