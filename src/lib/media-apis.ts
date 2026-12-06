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
