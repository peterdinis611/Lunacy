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
  | "pen"
  | "inspect"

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
  | "path"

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

export type TokenMode = "light" | "dark"

export type DesignToken = {
  id: string
  name: string
  kind: TokenKind
  value: string
  valueDark?: string
}

export type LayoutMode = "none" | "horizontal" | "vertical"

export type LayoutSizing = "fixed" | "hug" | "fill"

export type AutoLayout = {
  mode: LayoutMode
  gap: number
  padding: number
  align: "start" | "center" | "end" | "stretch"
  wrap?: boolean
  primarySizing?: LayoutSizing
  counterSizing?: LayoutSizing
}

export type SizeLimits = {
  minW?: number
  minH?: number
  maxW?: number
  maxH?: number
}

export type ChildSizing = {
  w?: LayoutSizing
  h?: LayoutSizing
}

export type Constraints = {
  left?: boolean
  right?: boolean
  top?: boolean
  bottom?: boolean
  centerX?: boolean
  centerY?: boolean
}

export type PrototypeTrigger = "click" | "hover" | "delay"

export type PrototypeLink = {
  id: string
  fromShapeId: string
  toShapeId: string
  trigger: PrototypeTrigger
  delayMs?: number
  label?: string
}

export type PathPoint = {
  x: number
  y: number
  cx?: number
  cy?: number
  cx2?: number
  cy2?: number
  kind?: "line" | "curve"
}

export type BreakpointId = "desktop" | "tablet" | "mobile" | string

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
  componentId?: string
  instanceOf?: string
  parentComponentId?: string
  variant?: string
  variantProps?: Record<string, string>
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
  fillToken?: string
  strokeToken?: string
  fontToken?: string
  radiusToken?: string
  spacingToken?: string
  layout?: AutoLayout
  layoutSizing?: ChildSizing
  sizeLimits?: SizeLimits
  constraints?: Constraints
  exportSlice?: boolean
  exportName?: string
  /** Vector path */
  pathData?: string
  pathPoints?: PathPoint[]
  pathClosed?: boolean
  booleanFillRule?: "nonzero" | "evenodd"
  booleanOp?: "union" | "subtract" | "intersect"
  /** Shape used as mask for others that reference this id via maskId */
  isMask?: boolean
  maskId?: string
  /** Responsive: which breakpoint frame this belongs to / represents */
  breakpoint?: BreakpointId
  /** Page this shape belongs to (real multi-page files). */
  pageId?: string
  /** Parent frame/group for nested frames (local coords relative to parent). */
  parentId?: string
}

export type DesignPage = {
  id: string
  name: string
  order: number
}

export type DesignFile = {
  id: string
  name: string
  updatedAt: number
  shapes: Shape[]
  tokens?: DesignToken[]
  prototypeLinks?: PrototypeLink[]
  orgId?: string
  tokenMode?: TokenMode
  activeBreakpoint?: BreakpointId
  /** Explicit page tree (migrated from legacy multi-board frames). */
  pages?: DesignPage[]
  activePageId?: string
  /** Currently focused board (frame id) in a multi-board file. */
  activeBoardId?: string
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
  | "libraries"
  | "a11y"
  | "ai"
  | "audit"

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
