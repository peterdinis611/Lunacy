import { safeImageHref, safePathData, safeSvgHref } from "./safe-url"

const BLOCKED_TAGS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "base",
  "form",
  "input",
  "button",
  "textarea",
  "video",
  "audio",
  "animate",
  "animatetransform",
  "animatemotion",
  "set",
  "handler",
])

const URL_ATTRS = new Set(["href", "xlink:href", "src"])

function regexSanitize(svg: string) {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(?:href|xlink:href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\1/gi, "")
}

function cleanElement(el: Element) {
  const tag = el.tagName.toLowerCase()
  if (BLOCKED_TAGS.has(tag)) {
    el.remove()
    return
  }

  for (const attr of Array.from(el.attributes)) {
    const name = attr.name.toLowerCase()
    if (
      name.startsWith("on") ||
      (name === "style" && /expression|javascript:|url\s*\(\s*['"]?\s*javascript:/i.test(attr.value)) ||
      /^\s*javascript:/i.test(attr.value)
    ) {
      el.removeAttribute(attr.name)
      continue
    }
    if (URL_ATTRS.has(name)) {
      const safe =
        tag === "use" && attr.value.trim().startsWith("#")
          ? safeSvgHref(attr.value)
          : tag === "use"
            ? null
            : tag === "image"
              ? safeImageHref(attr.value)
              : safeSvgHref(attr.value)
      if (!safe) el.removeAttribute(attr.name)
      else el.setAttribute(attr.name, safe)
    }
    if (name === "d") {
      el.setAttribute(attr.name, safePathData(attr.value))
    }
  }

  for (const child of Array.from(el.children)) cleanElement(child)
}

/** Strip active content from SVG markup before it is rendered or imported. */
export function sanitizeSvgMarkup(svg: string): string {
  const input = svg.trim()
  if (!input) return ""

  if (typeof DOMParser === "undefined") {
    return regexSanitize(input)
  }

  const doc = new DOMParser().parseFromString(input, "image/svg+xml")
  const root = doc.documentElement
  if (!root || root.nodeName.toLowerCase() !== "svg") {
    return regexSanitize(input)
  }
  if (doc.querySelector("parsererror")) {
    return regexSanitize(input)
  }

  cleanElement(root)
  return root.outerHTML
}
