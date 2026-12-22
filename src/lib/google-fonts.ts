export type GoogleFontItem = {
  family: string
  category: string
  variants: string[]
  popularity: number
}

export type GoogleFontsResponse = {
  fonts: GoogleFontItem[]
  source: "google-api" | "metadata" | "fallback"
  total: number
}

const loadedFamilies = new Set<string>()

export function fontFamilyCss(family: string) {
  return `"${family}", sans-serif`
}

/** Human label for a CSS font-family stack, including theme tokens. */
export function fontDisplayName(value?: string | null) {
  if (!value?.trim()) return "Outfit"
  const raw = value.trim()
  if (raw.includes("--font-outfit")) return "Outfit"
  if (raw.includes("--font-plex")) return "IBM Plex Mono"
  const first = raw.split(",")[0]?.trim() ?? raw
  return first.replace(/^["']|["']$/g, "") || "Outfit"
}

export function loadGoogleFont(family: string, weights: number[] = [400, 500, 600, 700]) {
  if (typeof document === "undefined") return
  if (loadedFamilies.has(family)) return
  loadedFamilies.add(family)

  const id = `gf-${family.toLowerCase().replace(/\s+/g, "-")}`
  if (document.getElementById(id)) return

  const weightParam = weights.join(";")
  const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weightParam}&display=swap`
  const link = document.createElement("link")
  link.id = id
  link.rel = "stylesheet"
  link.href = href
  document.head.appendChild(link)
}

export const FALLBACK_GOOGLE_FONTS: GoogleFontItem[] = [
  { family: "Inter", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 1 },
  { family: "Roboto", category: "sans-serif", variants: ["400", "500", "700"], popularity: 2 },
  { family: "Open Sans", category: "sans-serif", variants: ["400", "600", "700"], popularity: 3 },
  { family: "Montserrat", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 4 },
  { family: "Poppins", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 5 },
  { family: "Lato", category: "sans-serif", variants: ["400", "700"], popularity: 6 },
  { family: "Nunito", category: "sans-serif", variants: ["400", "600", "700"], popularity: 7 },
  { family: "Raleway", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 8 },
  { family: "Work Sans", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 9 },
  { family: "DM Sans", category: "sans-serif", variants: ["400", "500", "700"], popularity: 10 },
  { family: "Space Grotesk", category: "sans-serif", variants: ["400", "500", "700"], popularity: 11 },
  { family: "Manrope", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 12 },
  { family: "Playfair Display", category: "serif", variants: ["400", "500", "700"], popularity: 13 },
  { family: "Merriweather", category: "serif", variants: ["400", "700"], popularity: 14 },
  { family: "Lora", category: "serif", variants: ["400", "500", "700"], popularity: 15 },
  { family: "Source Serif 4", category: "serif", variants: ["400", "600", "700"], popularity: 16 },
  { family: "EB Garamond", category: "serif", variants: ["400", "500", "700"], popularity: 17 },
  { family: "Libre Baskerville", category: "serif", variants: ["400", "700"], popularity: 18 },
  { family: "JetBrains Mono", category: "monospace", variants: ["400", "500", "700"], popularity: 19 },
  { family: "Fira Code", category: "monospace", variants: ["400", "500", "700"], popularity: 20 },
  { family: "Source Code Pro", category: "monospace", variants: ["400", "600", "700"], popularity: 21 },
  { family: "IBM Plex Mono", category: "monospace", variants: ["400", "500", "600"], popularity: 22 },
  { family: "Oswald", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 23 },
  { family: "Bebas Neue", category: "display", variants: ["400"], popularity: 24 },
  { family: "Pacifico", category: "handwriting", variants: ["400"], popularity: 25 },
  { family: "Caveat", category: "handwriting", variants: ["400", "600", "700"], popularity: 26 },
  { family: "Dancing Script", category: "handwriting", variants: ["400", "600", "700"], popularity: 27 },
  { family: "Archivo Black", category: "display", variants: ["400"], popularity: 28 },
  { family: "Anton", category: "display", variants: ["400"], popularity: 29 },
  { family: "Outfit", category: "sans-serif", variants: ["400", "500", "600", "700"], popularity: 30 },
]
