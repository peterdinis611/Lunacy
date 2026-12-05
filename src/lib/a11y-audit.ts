import type { Shape } from "./types"

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.replace("#", "").trim()
  if (m.length === 3) {
    return {
      r: parseInt(m[0]! + m[0]!, 16),
      g: parseInt(m[1]! + m[1]!, 16),
      b: parseInt(m[2]! + m[2]!, 16),
    }
  }
  if (m.length >= 6) {
    return {
      r: parseInt(m.slice(0, 2), 16),
      g: parseInt(m.slice(2, 4), 16),
      b: parseInt(m.slice(4, 6), 16),
    }
  }
  return null
}

function luminance(hex: string) {
  const rgb = hexToRgb(hex)
  if (!rgb) return 0
  const lin = [rgb.r, rgb.g, rgb.b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!
}

export function contrastRatio(fg: string, bg: string) {
  const L1 = luminance(fg)
  const L2 = luminance(bg)
  const lighter = Math.max(L1, L2)
  const darker = Math.min(L1, L2)
  return (lighter + 0.05) / (darker + 0.05)
}

export type A11yIssue = {
  shapeId: string
  name: string
  kind: "contrast" | "touch-target" | "text-size"
  message: string
  severity: "warn" | "error"
}

export function auditShapes(shapes: Shape[], boardFill = "#ffffff"): A11yIssue[] {
  const issues: A11yIssue[] = []
  for (const s of shapes) {
    if (s.type === "frame" || !(s.visible ?? true)) continue
    if (s.type === "text") {
      const ratio = contrastRatio(
        s.fill.startsWith("#") ? s.fill : "#f4f4f7",
        boardFill.startsWith("#") ? boardFill : "#ffffff",
      )
      if (ratio < 4.5) {
        issues.push({
          shapeId: s.id,
          name: s.name,
          kind: "contrast",
          severity: ratio < 3 ? "error" : "warn",
          message: `Contrast ${ratio.toFixed(2)}:1 (need ≥ 4.5:1)`,
        })
      }
      if ((s.fontSize ?? 16) < 12) {
        issues.push({
          shapeId: s.id,
          name: s.name,
          kind: "text-size",
          severity: "warn",
          message: `Font size ${s.fontSize}px is under 12px`,
        })
      }
    }
    // Interactive-ish layers (buttons as rounded rects / components)
    if (
      (s.componentId || s.instanceOf || s.name.toLowerCase().includes("button")) &&
      (s.w < 44 || s.h < 44)
    ) {
      issues.push({
        shapeId: s.id,
        name: s.name,
        kind: "touch-target",
        severity: "warn",
        message: `Touch target ${Math.round(s.w)}×${Math.round(s.h)} (recommend ≥ 44×44)`,
      })
    }
  }
  return issues
}
