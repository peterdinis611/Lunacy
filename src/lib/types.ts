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
  | "prototype"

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

export type TokenKind = "color" | "spacing" | "font" | "radius"

export type DesignToken = {
  id: string
  name: string
  kind: TokenKind
  value: string
}

export type LayoutMode = "none" | "horizontal" | "vertical"

export type AutoLayout = {
  mode: LayoutMode
  gap: number
  padding: number
  align: "start" | "center" | "end" | "stretch"
}

export type Constraints = {
  left?: boolean
  right?: boolean
  top?: boolean
  bottom?: boolean
  centerX?: boolean
  centerY?: boolean
}

export type PrototypeLink = {
  id: string
  fromShapeId: string
  toShapeId: string
  trigger: "click"
  label?: string
}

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
  /** Master component id (same on master + can identify library). */
  componentId?: string
  /** Instance points at master componentId. */
  instanceOf?: string
  /** Nested master under another component. */
  parentComponentId?: string
  /** Variant key e.g. "primary/md". */
  variant?: string
  /** Variant property map e.g. { intent: "primary", size: "md" }. */
  variantProps?: Record<string, string>
  /** Field overrides on an instance (fill/text/…). */
  overrides?: Partial<
    Pick<
      Shape,
      | "fill"
      | "gradient"
      | "stroke"
      | "strokeWidth"
      | "text"
      | "opacity"
      | "fontSize"
      | "fontFamily"
      | "fontWeight"
      | "radius"
    >
  >
  /** Token refs — resolve via file.tokens. */
  fillToken?: string
  strokeToken?: string
  fontToken?: string
  radiusToken?: string
  spacingToken?: string
  /** Auto-layout for frames / groups. */
  layout?: AutoLayout
  /** Pin constraints relative to parent frame. */
  constraints?: Constraints
  /** Export this shape as a named slice. */
  exportSlice?: boolean
  exportName?: string
}

export type DesignFile = {
  id: string
  name: string
  updatedAt: number
  shapes: Shape[]
  tokens?: DesignToken[]
  prototypeLinks?: PrototypeLink[]
  orgId?: string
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
  | "tokens"
  | "search"
  | "prototype"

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
  | "fillToken"
  | "strokeToken"
  | "fontToken"
  | "radiusToken"
>

export type OrgRole = "owner" | "editor" | "viewer"
