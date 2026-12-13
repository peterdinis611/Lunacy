export type StockPhoto = {
  id: string
  src: string
  thumb: string
  w: number
  h: number
  alt: string
  photographer: string
  photographerUrl?: string
  pageUrl: string
  provider: string
  attribution: string
}

export type PhotosResponse = {
  photos: StockPhoto[]
  source: string
  total: number
  page: number
  perPage: number
  error?: string
}

export type IconifyIcon = {
  id: string
  prefix: string
  name: string
  svgUrl: string
  collection?: string
}

export type IconsResponse = {
  icons: IconifyIcon[]
  source: string
  total: number
  error?: string
}

export type ArtItem = {
  id: string
  src: string
  thumb: string
  title: string
  artist: string
  date?: string
  pageUrl: string
  provider: string
  license: string
  attribution: string
  w?: number
  h?: number
}

export type ArtResponse = {
  items: ArtItem[]
  source: string
  total: number
  page: number
  error?: string
}

export type ColorSwatch = { hex: string; name?: string }

export type ColorHarmony = {
  mode: string
  label: string
  colors: ColorSwatch[]
}

export type ColorsResponse = {
  seed: string
  harmonies: ColorHarmony[]
  contrast: Record<string, string>
  source: string
  error?: string
}

export type AvatarStyle = { id: string; label: string }

export type AvatarItem = {
  id: string
  style: string
  seed: string
  src: string
  label: string
}

export type AvatarsResponse = {
  styles: AvatarStyle[]
  avatars: AvatarItem[]
  source: string
  error?: string
}

export type GradientItem = {
  id: string
  name: string
  colors: string[]
  css: string
  fill: string
}

export type GradientsResponse = {
  gradients: GradientItem[]
  source: string
  total: number
  error?: string
}

export type QuoteItem = {
  id: string
  text: string
  author: string
  tags?: string[]
  length?: number
}

export type QuotesResponse = {
  quotes: QuoteItem[]
  source: string
  total: number
  error?: string
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Request failed: ${url}`)
  return res.json()
}

export function fetchStockPhotos(opts: {
  q: string
  source?: "picsum"
  page?: number
  perPage?: number
}) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.source) params.set("source", opts.source)
  if (opts.page) params.set("page", String(opts.page))
  if (opts.perPage) params.set("perPage", String(opts.perPage))
  return getJSON<PhotosResponse>(`/api/photos?${params}`)
}

export function fetchIcons(opts: { q: string; prefix?: string; limit?: number }) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.prefix) params.set("prefix", opts.prefix)
  if (opts.limit) params.set("limit", String(opts.limit))
  return getJSON<IconsResponse>(`/api/icons?${params}`)
}

export function fetchArt(opts: {
  q: string
  source?: "aic" | "met" | "cma" | "auto"
  page?: number
  limit?: number
}) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.source && opts.source !== "auto") params.set("source", opts.source)
  if (opts.page) params.set("page", String(opts.page))
  if (opts.limit) params.set("limit", String(opts.limit))
  return getJSON<ArtResponse>(`/api/art?${params}`)
}

export function fetchGradients(opts: { q?: string; limit?: number } = {}) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.limit) params.set("limit", String(opts.limit))
  return getJSON<GradientsResponse>(`/api/gradients?${params}`)
}

export function fetchQuotes(opts: { q?: string; limit?: number; page?: number } = {}) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.limit) params.set("limit", String(opts.limit))
  if (opts.page) params.set("page", String(opts.page))
  return getJSON<QuotesResponse>(`/api/quotes?${params}`)
}

export function fetchColorHarmonies(opts: { hex: string; remote?: boolean }) {
  const params = new URLSearchParams()
  params.set("hex", opts.hex.replace(/^#/, ""))
  if (opts.remote) params.set("remote", "1")
  return getJSON<ColorsResponse>(`/api/colors?${params}`)
}

export function fetchAvatars(opts: { style?: string; seed?: string; count?: number }) {
  const params = new URLSearchParams()
  if (opts.style) params.set("style", opts.style)
  if (opts.seed) params.set("seed", opts.seed)
  if (opts.count) params.set("count", String(opts.count))
  return getJSON<AvatarsResponse>(`/api/avatars?${params}`)
}

export type PaletteItem = {
  id: string
  name: string
  tags: string[]
  colors: string[]
}

export type PalettesResponse = {
  palettes: PaletteItem[]
  source: string
  total: number
  page: number
  perPage: number
}

export type PatternItem = {
  id: string
  name: string
  kind: string
  css: string
  previewCss: string
  description: string
}

export type PatternsResponse = {
  patterns: PatternItem[]
  source: string
  total: number
  color: string
  size: number
}

export type ContrastResponse = {
  foreground: string
  background: string
  ratio: number
  ratioLabel: string
  aa: { normal: boolean; large: boolean; ui: boolean }
  aaa: { normal: boolean; large: boolean }
  suggestion?: Record<string, string>
}

export type LoremResponse = {
  text: string
  format: string
  words: number
  source: string
}

export type EmojiItem = { emoji: string; name: string; tags: string[] }
export type EmojiResponse = { items: EmojiItem[]; source: string; total: number }

export function fetchPalettes(opts: { q?: string; tag?: string; page?: number; perPage?: number } = {}) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.tag) params.set("tag", opts.tag)
  if (opts.page) params.set("page", String(opts.page))
  if (opts.perPage) params.set("perPage", String(opts.perPage))
  return getJSON<PalettesResponse>(`/api/palettes?${params}`)
}

export function fetchPatterns(opts: {
  q?: string
  kind?: string
  color?: string
  size?: number
  limit?: number
} = {}) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.kind) params.set("kind", opts.kind)
  if (opts.color) params.set("color", opts.color.replace(/^#/, ""))
  if (opts.size) params.set("size", String(opts.size))
  if (opts.limit) params.set("limit", String(opts.limit))
  return getJSON<PatternsResponse>(`/api/patterns?${params}`)
}

export function fetchContrast(opts: { fg: string; bg: string }) {
  const params = new URLSearchParams()
  params.set("fg", opts.fg.replace(/^#/, ""))
  params.set("bg", opts.bg.replace(/^#/, ""))
  return getJSON<ContrastResponse>(`/api/contrast?${params}`)
}

export function fetchLorem(opts: {
  format?: "word" | "words" | "sentence" | "paragraph" | "title" | "headline"
  count?: number
  seed?: string
} = {}) {
  const params = new URLSearchParams()
  if (opts.format) params.set("format", opts.format)
  if (opts.count) params.set("count", String(opts.count))
  if (opts.seed) params.set("seed", opts.seed)
  return getJSON<LoremResponse>(`/api/lorem?${params}`)
}

export function fetchEmoji(opts: { q?: string; limit?: number } = {}) {
  const params = new URLSearchParams()
  if (opts.q) params.set("q", opts.q)
  if (opts.limit) params.set("limit", String(opts.limit))
  return getJSON<EmojiResponse>(`/api/emoji?${params}`)
}

export type ShadowItem = {
  id: string
  name: string
  level: number
  css: string
  x: number
  y: number
  blur: number
  spread: number
  color: string
  description: string
}

export type ShadowsResponse = {
  shadows: ShadowItem[]
  source: string
  total: number
  color: string
}

export type DeviceItem = {
  id: string
  name: string
  category: string
  w: number
  h: number
  ratio: number
  tags: string[]
}

export type DevicesResponse = {
  devices: DeviceItem[]
  source: string
  total: number
  page: number
  perPage: number
}

export type MixSwatch = { hex: string; t: number; label?: string }

export type MixResponse = {
  a: string
  b: string
  mode: string
  steps: number
  result: string
  ramp: MixSwatch[]
  source: string
}

export type TypeStep = {
  name: string
  index: number
  sizePx: number
  sizeRem: number
  lineHeight: number
  css: string
}

export type TypeScaleResponse = {
  base: number
  ratio: number
  ratioName: string
  steps: TypeStep[]
  source: string
  total: number
}

export function fetchShadows(opts: {
  color?: string
  id?: string
  level?: number
  q?: string
} = {}) {
  const params = new URLSearchParams()
  if (opts.color) params.set("color", opts.color.replace(/^#/, ""))
  if (opts.id) params.set("id", opts.id)
  if (opts.level !== undefined) params.set("level", String(opts.level))
  if (opts.q) params.set("q", opts.q)
  return getJSON<ShadowsResponse>(`/api/shadows?${params}`)
}

export function fetchDevices(opts: {
  category?: "phone" | "tablet" | "laptop" | "desktop" | "watch" | "social" | "print"
  q?: string
  page?: number
  perPage?: number
} = {}) {
  const params = new URLSearchParams()
  if (opts.category) params.set("category", opts.category)
  if (opts.q) params.set("q", opts.q)
  if (opts.page) params.set("page", String(opts.page))
  if (opts.perPage) params.set("perPage", String(opts.perPage))
  return getJSON<DevicesResponse>(`/api/devices?${params}`)
}

export function fetchMix(opts: {
  a: string
  b: string
  t?: number
  steps?: number
  mode?: "rgb" | "linear"
}) {
  const params = new URLSearchParams()
  params.set("a", opts.a.replace(/^#/, ""))
  params.set("b", opts.b.replace(/^#/, ""))
  if (opts.t !== undefined) params.set("t", String(opts.t))
  if (opts.steps) params.set("steps", String(opts.steps))
  if (opts.mode) params.set("mode", opts.mode)
  return getJSON<MixResponse>(`/api/mix?${params}`)
}

export function fetchTypeScale(opts: {
  base?: number
  ratio?:
    | "minor-second"
    | "major-second"
    | "minor-third"
    | "major-third"
    | "perfect-fourth"
    | "augmented-fourth"
    | "perfect-fifth"
    | "golden"
    | "custom"
  value?: number
  steps?: number
} = {}) {
  const params = new URLSearchParams()
  if (opts.base) params.set("base", String(opts.base))
  if (opts.ratio) params.set("ratio", opts.ratio)
  if (opts.value !== undefined) params.set("value", String(opts.value))
  if (opts.steps) params.set("steps", String(opts.steps))
  return getJSON<TypeScaleResponse>(`/api/type-scale?${params}`)
}

/** Fit remote image into a max board-friendly size while keeping aspect ratio. */
export function fitMediaSize(w: number, h: number, maxDim = 360) {
  const width = w > 0 ? w : maxDim
  const height = h > 0 ? h : maxDim
  const scale = Math.min(1, maxDim / Math.max(width, height))
  return {
    w: Math.max(48, Math.round(width * scale)),
    h: Math.max(48, Math.round(height * scale)),
  }
}
