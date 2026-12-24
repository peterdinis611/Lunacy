const MAX_SHAPES = 2500
const MAX_JSON_CHARS = 800_000
const MAX_TOKENS = 200
const MAX_PAGES = 80
const MAX_LINKS = 400
const MAX_OPS = 2000
export const MAX_NAME = 80
export const MAX_COMMENT = 2000
export const MAX_GUEST_NAME = 64
export const MAX_ORGS_PER_USER = 20
export const MAX_FOLDERS_PER_USER = 80
export const MAX_PENDING_UPLOADS = 8
export const MAX_UPLOADS_PER_USER = 60
export const UPLOAD_TICKET_TTL_MS = 15 * 60_000

function jsonSize(value: unknown) {
  try {
    return JSON.stringify(value)?.length ?? 0
  } catch {
    throw new Error("Invalid document")
  }
}

export function assertShapes(shapes: unknown) {
  if (!Array.isArray(shapes)) throw new Error("Invalid shapes")
  if (shapes.length > MAX_SHAPES) throw new Error("Too many shapes")
  if (jsonSize(shapes) > MAX_JSON_CHARS) throw new Error("Document too large")
  return shapes
}

export function assertOptionalList(
  value: unknown,
  max: number,
  label: string,
) {
  if (value === undefined) return
  if (!Array.isArray(value)) throw new Error(`Invalid ${label}`)
  if (value.length > max) throw new Error(`Too many ${label}`)
  if (jsonSize(value) > MAX_JSON_CHARS) throw new Error("Document too large")
}

export function assertFilePayload(args: {
  shapes?: unknown
  tokens?: unknown
  pages?: unknown
  prototypeLinks?: unknown
  ops?: unknown
  name?: string
}) {
  if (args.shapes !== undefined) assertShapes(args.shapes)
  assertOptionalList(args.tokens, MAX_TOKENS, "tokens")
  assertOptionalList(args.pages, MAX_PAGES, "pages")
  assertOptionalList(args.prototypeLinks, MAX_LINKS, "prototype links")
  if (args.ops !== undefined) {
    if (!Array.isArray(args.ops)) throw new Error("Invalid ops")
    if (args.ops.length > MAX_OPS) throw new Error("Too many ops")
  }
  if (args.name !== undefined && args.name.length > MAX_NAME) {
    throw new Error("Name too long")
  }
}

export function clip(value: string, max: number) {
  return value.trim().slice(0, max)
}
