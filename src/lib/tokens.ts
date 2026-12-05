import type { DesignFile, DesignToken, Shape, TokenKind } from "./types"
import { nanoid } from "nanoid"

export function resolveShapePaint(
  shape: Shape,
  tokens: DesignToken[] | undefined,
): { fill: string; stroke: string; radius: number; fontFamily?: string } {
  const byId = new Map((tokens ?? []).map((t) => [t.id, t]))
  const fill = shape.fillToken
    ? (byId.get(shape.fillToken)?.value ?? shape.fill)
    : shape.fill
  const stroke = shape.strokeToken
    ? (byId.get(shape.strokeToken)?.value ?? shape.stroke)
    : shape.stroke
  const radius = shape.radiusToken
    ? Number(byId.get(shape.radiusToken)?.value ?? shape.radius)
    : shape.radius
  const fontFamily = shape.fontToken
    ? (byId.get(shape.fontToken)?.value ?? shape.fontFamily)
    : shape.fontFamily
  return { fill, stroke, radius, fontFamily }
}

export function upsertToken(
  tokens: DesignToken[],
  input: { id?: string; name: string; kind: TokenKind; value: string },
): DesignToken[] {
  if (input.id) {
    return tokens.map((t) =>
      t.id === input.id
        ? { ...t, name: input.name, kind: input.kind, value: input.value }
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
