import { nanoid } from "nanoid"
import type { Shape } from "@/lib/types"

export function createDefaultBoardShapes(): Shape[] {
  return [
    {
      id: nanoid(8),
      name: "Board 1",
      type: "frame",
      x: 60,
      y: 60,
      w: 720,
      h: 480,
      fill: "#ffffff",
      stroke: "#d4d4dc",
      strokeWidth: 1,
      radius: 0,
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
      visible: true,
      locked: false,
    },
  ]
}
