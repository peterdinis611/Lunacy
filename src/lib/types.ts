export type Tool =
  | "select"
  | "frame"
  | "rect"
  | "ellipse"
  | "triangle"
  | "star"
  | "hexagon"
  | "diamond"
  | "arrow"
  | "heart"
  | "line"
  | "text"
  | "image"
  | "hand"
  | "eyedropper"

export type ShapeType =
  | "frame"
  | "rect"
  | "ellipse"
  | "triangle"
  | "star"
  | "hexagon"
  | "diamond"
  | "arrow"
  | "heart"
  | "line"
  | "text"
  | "image"

export type TextAlign = "left" | "center" | "right"

export type BlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "color-burn"
  | "hard-light"
  | "soft-light"
  | "difference"
  | "exclusion"

export type Shape = {
  id: string
  type: ShapeType
  name: string
  x: number
  y: number
  w: number
  h: number
  fill: string
  gradient?: string
  stroke: string
  strokeWidth: number
  radius: number
  opacity: number
  rotation?: number
  shadow?: boolean
  glow?: boolean
  blur?: number
  flipX?: boolean
  flipY?: boolean
  blendMode?: BlendMode
  brightness?: number
  contrast?: number
  saturate?: number
  text?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: number
  fontStyle?: "normal" | "italic"
  textAlign?: TextAlign
  letterSpacing?: number
  lineHeight?: number
  src?: string
  locked?: boolean
  visible?: boolean
  groupId?: string
}

export type DesignFile = {
  id: string
  name: string
  updatedAt: number
  shapes: Shape[]
}

export type SidebarTab =
  | "templates"
  | "elements"
  | "text"
  | "icons"
  | "photos"
  | "background"
  | "effects"
  | "adjust"
  | "brand"
  | "uploads"
  | "layers"

export type StyleClipboard = Pick<
  Shape,
  | "fill"
  | "gradient"
  | "stroke"
  | "strokeWidth"
  | "radius"
  | "opacity"
  | "shadow"
  | "glow"
  | "blur"
  | "fontSize"
  | "fontFamily"
  | "fontWeight"
  | "fontStyle"
  | "textAlign"
  | "letterSpacing"
  | "lineHeight"
>
