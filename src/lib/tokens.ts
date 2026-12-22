import type { DesignFile, DesignToken, Shape, TokenKind, TokenMode } from "./types"
import { nanoid } from "nanoid"

export function tokenValue(token: DesignToken, mode: TokenMode = "light") {
  if (mode === "dark" && token.valueDark) return token.valueDark
  return token.value
}

export function resolveShapePaint(
  shape: Shape,
  tokens: DesignToken[] | undefined,
  mode: TokenMode = "light",
): { fill: string; stroke: string; radius: number; fontFamily?: string } {
  const byId = new Map((tokens ?? []).map((t) => [t.id, t]))
  const fill = shape.fillToken
    ? (tokenValue(byId.get(shape.fillToken) ?? { value: shape.fill } as DesignToken, mode) ??
      shape.fill)
    : shape.fill
  const stroke = shape.strokeToken
    ? (tokenValue(
        byId.get(shape.strokeToken) ?? ({ value: shape.stroke } as DesignToken),
        mode,
      ) ?? shape.stroke)
    : shape.stroke
  const radius = shape.radiusToken
    ? Number(
        tokenValue(
          byId.get(shape.radiusToken) ?? ({ value: String(shape.radius) } as DesignToken),
          mode,
        ) ?? shape.radius,
      )
    : shape.radius
  const fontFamily = shape.fontToken
    ? (tokenValue(
        byId.get(shape.fontToken) ?? ({ value: shape.fontFamily ?? "" } as DesignToken),
        mode,
      ) ?? shape.fontFamily)
    : shape.fontFamily
  return { fill, stroke, radius, fontFamily }
}

export function upsertToken(
  tokens: DesignToken[],
  input: {
    id?: string
    name: string
    kind: TokenKind
    value: string
    valueDark?: string
  },
): DesignToken[] {
  if (input.id) {
    return tokens.map((t) =>
      t.id === input.id
        ? {
            ...t,
            name: input.name,
            kind: input.kind,
            value: input.value,
            valueDark: input.valueDark ?? t.valueDark,
          }
        : t,
    )
  }
  return [
    ...tokens,
    {
      id: nanoid(8),
      name: input.name,
      kind: input.kind,
      value: input.value,
      valueDark: input.valueDark,
    },
  ]
}

export function removeToken(tokens: DesignToken[], id: string): DesignToken[] {
  return tokens.filter((t) => t.id !== id)
}

export function tokensFromPalette(
  name: string,
  colors: string[],
): DesignToken[] {
  return colors.map((value, i) => ({
    id: nanoid(8),
    name: `${name}/${i + 1}`,
    kind: "color" as const,
    value,
  }))
}

export function getFileTokens(file: DesignFile | null | undefined): DesignToken[] {
  return file?.tokens ?? []
}

function cssVarName(name: string) {
  return `--${name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "token"}`
}

export function tokensToCss(
  tokens: DesignToken[] | undefined,
  mode: TokenMode = "light",
): string {
  const rows = (tokens ?? []).map(
    (token) => `  ${cssVarName(token.name)}: ${tokenValue(token, mode)};`,
  )
  return [":root {", ...rows, "}"].join("\n")
}

export function applyTokenModeToShapes(
  shapes: Shape[],
  tokens: DesignToken[] | undefined,
  mode: TokenMode,
): Shape[] {
  return shapes.map((shape) => {
    const paint = resolveShapePaint(shape, tokens, mode)
    return {
      ...shape,
      fill: shape.fillToken ? paint.fill : shape.fill,
      stroke: shape.strokeToken ? paint.stroke : shape.stroke,
      radius: shape.radiusToken ? paint.radius : shape.radius,
      fontFamily: shape.fontToken ? paint.fontFamily : shape.fontFamily,
    }
  })
}
