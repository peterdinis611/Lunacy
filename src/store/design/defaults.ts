import type { Shape, ShapeType } from "@/lib/types"

export type HistorySnapshot = Shape[]

export const MAX_HISTORY = 40

export function pushPast(
  past: HistorySnapshot[],
  current: Shape[],
): HistorySnapshot[] {
  const next = [...past, structuredClone(current)]
  return next.length > MAX_HISTORY
    ? next.slice(next.length - MAX_HISTORY)
    : next
}

export const defaultShape = (type: ShapeType): Omit<Shape, "id" | "name"> => ({
  type,
  x: 160,
  y: 160,
  w:
    type === "text"
      ? 280
      : type === "line"
        ? 220
        : type === "image"
          ? 260
          : type === "arrow"
            ? 220
            : type === "path"
              ? 200
              : 180,
  h:
    type === "text"
      ? 56
      : type === "line"
        ? 4
        : type === "image"
          ? 200
          : type === "ellipse" ||
              type === "star" ||
              type === "hexagon" ||
              type === "heart"
            ? 160
            : type === "arrow"
              ? 72
              : type === "diamond"
                ? 160
                : type === "path"
                  ? 160
                  : 120,
  fill:
    type === "frame"
      ? "#ffffff"
      : type === "text"
        ? "#f4f4f7"
        : type === "ellipse"
          ? "#31efb8"
          : type === "star"
            ? "#ffb020"
            : type === "triangle"
              ? "#38bdf8"
              : type === "hexagon"
                ? "#a855f7"
                : type === "diamond"
                  ? "#22c55e"
                  : type === "arrow"
                    ? "#ff3270"
                    : type === "heart"
                      ? "#ff3270"
                      : "#ff3270",
  stroke:
    type === "frame" ? "#343442" : type === "line" ? "#f4f4f7" : "transparent",
  strokeWidth: type === "frame" ? 1 : type === "line" ? 4 : 0,
  radius: type === "ellipse" ? 999 : type === "frame" || type === "line" ? 0 : 12,
  opacity: 1,
  rotation: 0,
  shadow: false,
  glow: false,
  blur: 0,
  flipX: false,
  flipY: false,
  blendMode: "normal",
  brightness: 100,
  contrast: 100,
  saturate: 100,
  text: type === "text" ? "Klikni dvakrát pre úpravu" : undefined,
  fontSize: 32,
  fontFamily: "var(--font-outfit), sans-serif",
  fontWeight: 600,
  fontStyle: "normal",
  textAlign: "left",
  letterSpacing: 0,
  lineHeight: 1.2,
  visible: true,
  locked: false,
  pathPoints: type === "path" ? [] : undefined,
  pathClosed: type === "path" ? false : undefined,
  booleanFillRule: type === "path" ? "nonzero" : undefined,
})
