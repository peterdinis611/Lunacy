"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import { createDefaultBoardShapes } from "@/lib/default-board"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BrandLockup } from "@/components/brand/BrandMark"
import { BRAND_NAME } from "@/lib/site"
import { loadGoogleFont } from "@/lib/google-fonts"
import { LocaleSwitcher, displayUserName, useI18n } from "@/i18n"
import { BoardDemo, type DemoStep } from "./BoardDemo"

const BAND_TONES = ["tone-pink", "tone-mint", "tone-paper", "tone-amber"] as const

const JSON_DOC = `{
  "name": "Intro",
  "updatedAt": "2026-12-04",
  "shapes": [
    { "name": "Board 1", "type": "frame", "w": 720, "h": 480 },
    { "name": "Panel", "type": "rect", "w": 280, "h": 160, "fill": "#ff3270" },
    { "name": "Dot", "type": "ellipse", "w": 96, "h": 96, "fill": "#31efb8" },
    { "name": "Title", "type": "text", "text": "frame", "fontSize": 32 }
  ]
}`

export function Landing() {
  const { dict } = useI18n()
  const router = useRouter()
  const { isAuthenticated } = useConvexAuth()
  const createFile = useMutation(api.files.create)
  const landingRef = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState<Record<string, boolean>>({
    local: true,
    svg: true,
    stack: false,
    export: false,
  })
  const [fileName, setFileName] = useState("")

  useEffect(() => {
    const root = landingRef.current
    root?.classList.add("js")

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add("is-in")
          reveal.unobserve(entry.target)
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" },
    )
    root
      ?.querySelectorAll("[data-reveal]")
      .forEach((node) => reveal.observe(node))

    return () => {
      root?.classList.remove("js")
      reveal.disconnect()
    }
  }, [dict])

  function toggle(id: string) {
    setOn((current) => ({ ...current, [id]: !current[id] }))
  }

  async function openFile(event: FormEvent) {
    event.preventDefault()
    if (!isAuthenticated) {
      router.push("/register")
      return
    }
    const name = fileName.trim() || dict.cta.placeholder
    const id = await createFile({
      name,
      shapes: createDefaultBoardShapes(),
    })
    router.push(`/file/${id}`)
  }

  return (
    <div className="landing" ref={landingRef}>
      <LandingHero />
      <main>
        <ProductTour />

        <section className="features-section" id="features">
          <div className="features-head">
            <h2 data-reveal>{dict.features.title}</h2>
            <p data-reveal style={{ ["--d" as string]: 1 }}>
              {dict.features.subtitle}
            </p>
          </div>
          <div className="features-grid">
            {dict.features.items.map((item, index) => (
              <article
                key={item.title}
                className="feature-card"
                data-reveal
                style={{ ["--d" as string]: index }}
              >
                <span className="feature-index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flow-section" id="flow">
          <div className="flow-head">
            <h2 data-reveal>{dict.flow.title}</h2>
            <p data-reveal style={{ ["--d" as string]: 1 }}>
              {dict.flow.subtitle}
            </p>
          </div>
          <ol className="flow-list">
            {dict.flow.items.map((item, index) => (
              <li
                key={item.step}
                data-reveal
                style={{ ["--d" as string]: index }}
              >
                <span className="flow-step">{item.step}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="show-section" id="vystupy">
          <Tabs className="show-grid" defaultValue="frame">
            <div className="show-names">
              <h2 data-reveal>{dict.show.title}</h2>
              <TabsList
                className="show-tabs"
                aria-label={dict.show.formatAria}
                data-reveal
                style={{ ["--d" as string]: 1 }}
              >
                <TabsTrigger value="frame">{dict.show.frame}</TabsTrigger>
                <TabsTrigger value="layers">{dict.show.layers}</TabsTrigger>
                <TabsTrigger value="json">{dict.show.json}</TabsTrigger>
              </TabsList>
            </div>
            <div
              className="show-stage"
              data-reveal
              style={{ ["--d" as string]: 1 }}
            >
              <div className="sheet-stack" data-ui>
                <TabsContent value="frame">
                  <article className="sheet is-on">
                    <h3>{dict.show.intro}</h3>
                    <p className="meta">{dict.show.boardMeta}</p>
                    <table>
                      <thead>
                        <tr>
                          <th>{dict.show.colName}</th>
                          <th>{dict.show.colType}</th>
                          <th>{dict.show.colSize}</th>
                          <th>{dict.show.colFill}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Board 1</td>
                          <td>frame</td>
                          <td>720 × 480</td>
                          <td>—</td>
                        </tr>
                        <tr>
                          <td>Panel</td>
                          <td>rect</td>
                          <td>280 × 160</td>
                          <td>#ff3270</td>
                        </tr>
                        <tr>
                          <td>Bod</td>
                          <td>ellipse</td>
                          <td>96 × 96</td>
                          <td>#31efb8</td>
                        </tr>
                        <tr>
                          <td>Názov</td>
                          <td>text</td>
                          <td>32 px</td>
                          <td>frame</td>
                        </tr>
                      </tbody>
                    </table>
                  </article>
                </TabsContent>
                <TabsContent value="layers">
                  <article className="sheet narrow is-on">
                    <h3>{dict.show.layersTitle}</h3>
                    <p className="meta">{dict.show.layersMeta}</p>
                    <table>
                      <tbody>
                        <tr>
                          <td>Názov</td>
                          <td>text</td>
                          <td>{dict.show.visible}</td>
                        </tr>
                        <tr>
                          <td>Bod</td>
                          <td>ellipse</td>
                          <td>{dict.show.visible}</td>
                        </tr>
                        <tr>
                          <td>Panel</td>
                          <td>rect</td>
                          <td>{dict.show.selected}</td>
                        </tr>
                        <tr>
                          <td>Board 1</td>
                          <td>frame</td>
                          <td>{dict.show.visible}</td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="sum">{dict.show.layersSum}</p>
                  </article>
                </TabsContent>
                <TabsContent value="json">
                  <article className="sheet slim is-on">
                    <h3>{dict.show.jsonTitle}</h3>
                    <p className="meta">{dict.show.jsonMeta}</p>
                    <pre>
                      <code>{JSON_DOC}</code>
                    </pre>
                  </article>
                </TabsContent>
              </div>
            </div>
          </Tabs>
        </section>

        <section id="vlastnosti">
          {dict.bands.map((band, index) => {
            const active = on[band.id]
            const Tag = index === 0 ? "h2" : "p"
            return (
              <div
                key={band.id}
                className={
                  active
                    ? `band is-on ${BAND_TONES[index] ?? "tone-pink"}`
                    : "band"
                }
                data-reveal
                style={{ ["--d" as string]: index }}
              >
                <Tag className={index === 0 ? undefined : "band-line"}>
                  {band.line}
                </Tag>
                {active ? <p className="consequence">{band.detail}</p> : null}
                <Switch
                  className="landing-switch band-switch"
                  data-ui
                  aria-label={band.line}
                  checked={!!active}
                  onCheckedChange={() => toggle(band.id)}
                />
              </div>
            )
          })}
        </section>

        <section className="list-section" id="klavesy">
          <h2 data-reveal>{dict.keysTitle}</h2>
          <div
            className="list-col"
            data-reveal
            style={{ ["--d" as string]: 1 }}
          >
            <p className="group-label">{dict.toolsTitle}</p>
            <ul className="rows">
              {dict.tools.map(([name, key, color]) => (
                <li key={name}>
                  <span>
                    <i className="dot" style={{ background: color }} />
                    {name}
                  </span>
                  <b>{key}</b>
                </li>
              ))}
            </ul>
            <p className="group-label">{dict.fieldsTitle}</p>
            <ul className="rows">
              {dict.fields.map(([name, unit]) => (
                <li key={name}>
                  <span>
                    <i className="dot" style={{ background: "#f4f4f7" }} />
                    {name}
                  </span>
                  <b>{unit}</b>
                </li>
              ))}
            </ul>
          </div>
          <div className="media-col">
            <figure data-reveal style={{ ["--d" as string]: 2 }}>
              <Image
                src="/media/design-for-a-wall-decoration-over-an.jpg"
                width={3460}
                height={1924}
                sizes="(max-width: 800px) calc(100vw - 40px), (max-width: 1440px) 40vw, 55vw"
                alt={dict.mediaAlt}
              />
              <figcaption>{dict.mediaCaption}</figcaption>
            </figure>
            <figure data-reveal style={{ ["--d" as string]: 3 }}>
              <video
                controls
                muted
                playsInline
                preload="none"
                poster="/media/writing-with-fountain-pen-poster.jpg"
                width={854}
                height={436}
              >
                <source
                  src="/media/writing-with-fountain-pen.webm"
                  type="video/webm"
                />
              </video>
              <figcaption>{dict.videoCaption}</figcaption>
            </figure>
          </div>
        </section>

        <section className="cta" id="subor">
          <form onSubmit={openFile}>
            <h2 className="cta-sentence" data-reveal>
              <span className="cta-lead">{dict.cta.lead}</span>
              <Input
                name="file"
                value={fileName}
                placeholder={dict.cta.placeholder}
                aria-label={dict.cta.fileAria}
                onChange={(event) => setFileName(event.target.value)}
              />
              <Button type="submit">{dict.cta.open}</Button>
            </h2>
            <p
              className="cta-note"
              data-reveal
              style={{ ["--d" as string]: 1 }}
            >
              {dict.cta.note}
            </p>
          </form>
        </section>
      </main>
      <LandingFooter />
    </div>
  )
}

const HERO_COLORS = [
  { id: "ink", hex: "#f4f4f7", label: "Ink" },
  { id: "pink", hex: "#ff3270", label: "Pink" },
  { id: "mint", hex: "#31efb8", label: "Mint" },
  { id: "amber", hex: "#ffb020", label: "Amber" },
  { id: "sky", hex: "#38bdf8", label: "Sky" },
  { id: "paper", hex: "#f5efe6", label: "Paper" },
] as const

const HERO_FONTS = [
  {
    id: "outfit",
    label: "Outfit",
    family: "var(--font-outfit), Outfit, sans-serif",
    remote: null,
    variable: true,
  },
  {
    id: "plex",
    label: "Plex Mono",
    family: "var(--font-plex), 'IBM Plex Mono', monospace",
    remote: null,
    variable: false,
  },
  {
    id: "syne",
    label: "Syne",
    family: '"Syne", sans-serif',
    remote: "Syne",
    variable: true,
  },
  {
    id: "fraunces",
    label: "Fraunces",
    family: '"Fraunces", serif',
    remote: "Fraunces",
    variable: true,
  },
  {
    id: "playfair",
    label: "Playfair",
    family: '"Playfair Display", serif',
    remote: "Playfair Display",
    variable: false,
  },
  {
    id: "bebas",
    label: "Bebas",
    family: '"Bebas Neue", sans-serif',
    remote: "Bebas Neue",
    variable: false,
  },
] as const

function LandingHero() {
  const { dict } = useI18n()
  const me = useQuery(api.users.me)
  const { isAuthenticated } = useConvexAuth()
  const [weight, setWeight] = useState(640)
  const [track, setTrack] = useState(-4)
  const [upper, setUpper] = useState(false)
  const [colorId, setColorId] = useState<(typeof HERO_COLORS)[number]["id"]>("ink")
  const [fontId, setFontId] = useState<(typeof HERO_FONTS)[number]["id"]>("outfit")

  const color = HERO_COLORS.find((c) => c.id === colorId) ?? HERO_COLORS[0]
  const font = HERO_FONTS.find((f) => f.id === fontId) ?? HERO_FONTS[0]

  useEffect(() => {
    if (font.remote) loadGoogleFont(font.remote, [400, 500, 600, 700, 800])
  }, [font])

  return (
    <header className="hero">
      <div className="hero-bar">
        <a className="wordmark inline-flex items-center" href="#ako">
          <BrandLockup size="sm" />
        </a>
        <div className="hero-actions">
          <LocaleSwitcher />
          {isAuthenticated && me ? (
            <Link className="hero-user" href="/workspace">
              <span className="hero-user-dot" aria-hidden="true" />
              {displayUserName(me.name, me.username)}
            </Link>
          ) : (
            <>
              <Link className="hero-link" href="/login">
                {dict.hero.signIn}
              </Link>
              <Link className="hero-link hero-link-outline" href="/register">
                {dict.hero.register}
              </Link>
            </>
          )}
          <Button className="hero-go" asChild>
            <Link href="/workspace">{dict.hero.openWorkspace}</Link>
          </Button>
        </div>
      </div>
      <div className="hero-mid">
        <div className="hero-cluster">
          <div className="chip chip-weight" data-ui>
            <span className="chip-top">
              {dict.hero.weight} <b>{weight}</b>
            </span>
            <Slider
              className="hero-slider"
              min={420}
              max={780}
              value={[weight]}
              aria-label={dict.hero.weight}
              onValueChange={([value]) => setWeight(value)}
            />
          </div>

          <div className="chip chip-color" data-ui>
            <span className="chip-top">
              {dict.hero.color} <b>{color.hex}</b>
            </span>
            <div className="chip-swatches" role="group" aria-label={dict.hero.color}>
              {HERO_COLORS.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  title={swatch.label}
                  aria-label={swatch.label}
                  aria-pressed={colorId === swatch.id}
                  className={
                    colorId === swatch.id ? "chip-swatch is-on" : "chip-swatch"
                  }
                  style={{ background: swatch.hex }}
                  onClick={() => setColorId(swatch.id)}
                />
              ))}
            </div>
          </div>

          <h1
            className="hero-title"
            style={{
              ["--wght" as string]: weight,
              color: color.hex,
              fontFamily: font.family,
              fontVariationSettings: font.variable
                ? `"wght" ${weight}`
                : undefined,
              fontWeight: font.variable ? undefined : Math.min(700, weight),
              letterSpacing: `${track / 100}em`,
              textTransform: upper ? "uppercase" : "none",
            }}
          >
            <span className="line">
              <span data-line style={{ ["--i" as string]: 0 }}>
                {dict.hero.titleLine1}
              </span>
            </span>{" "}
            <span className="line">
              <span data-line style={{ ["--i" as string]: 1 }}>
                {dict.hero.titleLine2}
              </span>
            </span>
          </h1>
          <div className="chip chip-track" data-ui>
            <span className="chip-top">
              {dict.hero.tracking} <b>{(track / 100).toFixed(2)}</b>
            </span>
            <Slider
              className="hero-slider"
              min={-6}
              max={12}
              value={[track]}
              aria-label={dict.hero.tracking}
              onValueChange={([value]) => setTrack(value)}
            />
          </div>

          <div className="chip chip-font" data-ui>
            <span className="chip-top">
              {dict.hero.font} <b>{font.label}</b>
            </span>
            <div className="chip-fonts" role="group" aria-label={dict.hero.font}>
              {HERO_FONTS.map((face) => (
                <button
                  key={face.id}
                  type="button"
                  aria-pressed={fontId === face.id}
                  className={
                    fontId === face.id ? "chip-font-btn is-on" : "chip-font-btn"
                  }
                  style={{ fontFamily: face.family }}
                  onMouseEnter={() => {
                    if (face.remote) loadGoogleFont(face.remote, [400, 700])
                  }}
                  onClick={() => {
                    if (face.remote) {
                      loadGoogleFont(face.remote, [400, 500, 600, 700, 800])
                    }
                    setFontId(face.id)
                  }}
                >
                  Aa
                </button>
              ))}
            </div>
          </div>

          <div className="chip chip-case" data-ui>
            <span className="chip-top">
              {dict.hero.caps}{" "}
              <b>{upper ? dict.hero.on : dict.hero.off}</b>
            </span>
            <Switch
              className="landing-switch case-switch"
              aria-label={dict.hero.caps}
              checked={upper}
              onCheckedChange={setUpper}
            />
          </div>
          <p className="hero-support">{dict.hero.support}</p>
          <a className="hero-demo-link" href="#ako">
            {dict.hero.tryCanvas} <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </header>
  )
}

function ProductTour() {
  const { dict } = useI18n()
  const sectionRef = useRef<HTMLElement>(null)
  const stepsRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<DemoStep>("empty")
  const [handsOn, setHandsOn] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    const steps = Array.from(
      stepsRef.current?.querySelectorAll<HTMLElement>("[data-step]") ?? [],
    )
    if (!section || handsOn) return

    const desktop = window.matchMedia(
      "(min-width: 701px) and (prefers-reduced-motion: no-preference)",
    )
    let visible = false
    let frame = 0
    let current: DemoStep | undefined

    function update() {
      frame = 0
      let next: DemoStep = "empty"
      if (desktop.matches) {
        const line = window.innerHeight * 0.58
        for (const article of steps) {
          if (article.getBoundingClientRect().top > line) break
          next = article.dataset.step as DemoStep
        }
      }
      if (current !== next) {
        current = next
        setStep(next)
      }
    }

    function queue() {
      if (visible && !frame) frame = requestAnimationFrame(update)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) queue()
      else {
        cancelAnimationFrame(frame)
        frame = 0
      }
    })
    observer.observe(section)
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    desktop.addEventListener("change", queue)

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
      desktop.removeEventListener("change", queue)
      cancelAnimationFrame(frame)
    }
  }, [handsOn, dict])

  return (
    <section className="pin-section" id="ako" ref={sectionRef}>
      <div className="pin-grid">
        <h2 data-reveal>{dict.tour.title}</h2>
        <div className="pin-copy" ref={stepsRef}>
          {dict.tour.steps.map((item, index) => (
            <article
              key={item.id}
              className={!handsOn && step === item.id ? "step is-on" : "step"}
              data-step={item.id}
            >
              <span className="step-count" aria-hidden="true">
                0{index + 1}
              </span>
              <div>
                <p>{item.title}</p>
                <p className="step-note">{item.note}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="pin-stage" data-reveal style={{ ["--d" as string]: 1 }}>
          <BoardDemo scrollStep={step} onInteract={() => setHandsOn(true)} />
        </div>
      </div>
    </section>
  )
}

function LandingFooter() {
  const { dict, locale } = useI18n()

  return (
    <footer className="site-footer">
      <div className="tile tile-statement" data-reveal>
        <p>{dict.footer.statement}</p>
        <p className="legal">{dict.footer.legal}</p>
      </div>
      <nav
        className="tile tile-nav"
        data-reveal
        style={{ ["--d" as string]: 1 }}
      >
        <ul>
          <li>
            <Link href="/workspace">{dict.footer.navWorkspace}</Link>
          </li>
          <li>
            <Link href="/login">{dict.footer.navLogin}</Link>
          </li>
          <li>
            <Link href="/register">{dict.footer.navRegister}</Link>
          </li>
          <li>
            <a href="#ako">{dict.footer.navHow}</a>
          </li>
          <li>
            <a href="#features">{dict.features.title}</a>
          </li>
          <li>
            <a href="#vystupy">{dict.footer.navShow}</a>
          </li>
          <li>
            <a href="#klavesy">{dict.footer.navKeys}</a>
          </li>
        </ul>
      </nav>
      <div
        className="tile tile-time"
        data-reveal
        style={{ ["--d" as string]: 2 }}
      >
        <p>{dict.footer.thisBrowser}</p>
        <LandingClock locale={locale} />
      </div>
      <div
        className="tile tile-origin"
        data-reveal
        style={{ ["--d" as string]: 3 }}
      >
        <Link href="/register">{dict.footer.createAccount}</Link>
        <p className="legal">{dict.footer.createLegal}</p>
      </div>
      <div className="tile tile-mark">
        <h2>{BRAND_NAME}</h2>
      </div>
      <Link className="tile tile-go" href="/workspace">
        <span>{dict.footer.openWorkspace}</span>
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <path
            d="M8 32h40M36 16l16 16-16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
          />
        </svg>
      </Link>
      <p className="credits">{dict.footer.credits}</p>
    </footer>
  )
}

function LandingClock({ locale }: { locale: string }) {
  const [clock, setClock] = useState("--:--")

  useEffect(() => {
    const tag =
      locale === "en" ? "en-US" : locale === "cs" ? "cs-CZ" : "sk-SK"
    const format = new Intl.DateTimeFormat(tag, {
      hour: "2-digit",
      minute: "2-digit",
    })
    const tick = () => setClock(format.format(new Date()))
    tick()
    const timer = window.setInterval(tick, 15000)
    return () => window.clearInterval(timer)
  }, [locale])

  return <p className="clock">{clock}</p>
}
