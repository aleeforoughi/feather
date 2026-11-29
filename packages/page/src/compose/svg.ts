// The art atom's drawing: inline SVG, cleaned to drawing before Feather draws it. Only one <svg> with a viewBox,
// known shape tags and attributes, no script, no event handlers, no styles, no outside links, no foreignObject; every
// href stays inside the drawing (#id). The output is rebuilt from what was parsed (never the input passed through),
// so a tag or attribute that is not on the lists cannot reach the page. Deterministic, no DOM: it runs on the server.

const TAGS = new Set(["svg", "g", "path", "circle", "ellipse", "line", "polyline", "polygon", "rect", "text", "tspan", "defs", "lineargradient", "radialgradient", "stop", "clippath", "mask", "pattern", "title", "desc", "use", "symbol"])
const ATTRS = new Set(
  (
    "viewbox xmlns width height x y x1 x2 y1 y2 cx cy r rx ry d points transform fill stroke stroke-width stroke-linecap stroke-linejoin " +
    "stroke-dasharray stroke-dashoffset stroke-miterlimit opacity fill-opacity stroke-opacity fill-rule clip-rule offset stop-color stop-opacity id " +
    "clip-path mask gradientunits gradienttransform patternunits patterncontentunits fx fy text-anchor dominant-baseline font-size font-weight " +
    "font-style letter-spacing dx dy href xlink:href preserveaspectratio vector-effect pathlength aria-hidden role focusable xmlns:xlink"
  ).split(" "),
)
/** SVG's own casing for the attributes the parser lowercases. */
const CASED: Record<string, string> = { viewbox: "viewBox", gradientunits: "gradientUnits", gradienttransform: "gradientTransform", patternunits: "patternUnits", patterncontentunits: "patternContentUnits", preserveaspectratio: "preserveAspectRatio", pathlength: "pathLength", lineargradient: "linearGradient", radialgradient: "radialGradient", clippath: "clipPath" }

const MAX = 60000

const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const escAttr = (s: string) => escText(s).replace(/"/g, "&quot;")
/** The entities a drawing's text may carry, decoded once so they are escaped exactly once on the way out. */
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e: string) => {
    const k = e.toLowerCase()
    if (k[0] === "#") {
      const n = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ""
    }
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[k] ?? m
  })

/** A value that reaches outside the drawing, or runs code. */
const UNSAFE_VALUE = /url\(\s*['"]?(?!#)|expression\(|javascript:|data:|@import|<|>/i

/**
 * The drawing, cleaned; the empty string when it is not a drawing (then the validator asks for one). `colors` maps
 * the theme variables a writer may name (var(--ink)…) to Feather's own, so the drawing takes the brand's colours.
 */
export function cleanSvg(input: string, colors: Record<string, string> = {}): string {
  const t = (input ?? "").trim()
  if (t.length > MAX || !/^<svg\b/i.test(t) || !/<\/svg>$/i.test(t) || !/viewbox\s*=/i.test(t)) return ""
  if (/<!\[CDATA\[|<!DOCTYPE|<!ENTITY|<\?/i.test(t)) return ""
  const out: string[] = []
  const open: string[] = []
  let svgs = 0
  // A tag, a comment, or text. Attribute values are quoted; an unquoted value is not a drawing.
  const re = /<!--[\s\S]*?-->|<\s*(\/?)\s*([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)\s*>|([^<]+)|(<)/g
  let m: RegExpExecArray | null
  let consumed = 0
  while ((m = re.exec(t))) {
    consumed = re.lastIndex
    if (m[0].startsWith("<!--")) continue
    if (m[6]) return "" // a stray "<": not well formed
    if (m[5] !== undefined) {
      if (open.length === 0) {
        if (m[5].trim()) return ""
        continue
      }
      out.push(escText(decode(m[5])))
      continue
    }
    const closing = m[1] === "/"
    const tag = m[2].toLowerCase()
    if (!TAGS.has(tag)) return ""
    const name = CASED[tag] ?? tag
    if (closing) {
      if (open.pop() !== tag) return ""
      out.push(`</${name}>`)
      continue
    }
    if (tag === "svg") {
      svgs += 1
      if (svgs > 1 || open.length) return ""
    } else if (open.length === 0) return ""
    const attrs: string[] = []
    for (const a of (m[3] ?? "").matchAll(/([^\s=>/]+)\s*=\s*("[^"]*"|'[^']*')/g)) {
      const attr = a[1].toLowerCase()
      let value = decode(a[2].slice(1, -1))
      if (!ATTRS.has(attr) || attr.startsWith("on")) continue
      if ((attr === "href" || attr === "xlink:href") && !/^#[\w-]+$/.test(value)) continue
      if (UNSAFE_VALUE.test(value)) continue
      if (attr === "xmlns" && value !== "http://www.w3.org/2000/svg") continue
      if (attr === "xmlns:xlink" && value !== "http://www.w3.org/1999/xlink") continue
      value = value.replace(/var\(\s*(--[\w-]+)\s*\)/g, (whole, v: string) => colors[v] ?? whole)
      attrs.push(`${CASED[attr] ?? attr}="${escAttr(value)}"`)
    }
    const self = m[4] === "/"
    out.push(`<${name}${attrs.length ? ` ${attrs.join(" ")}` : ""}${self ? "/>" : ">"}`)
    if (!self) open.push(tag)
  }
  if (consumed !== t.length || open.length !== 0 || svgs !== 1) return ""
  return out.join("")
}

/** The marks a drawing makes: shapes, paths, text and uses. */
export function marks(svg: string): number {
  return (svg.match(/<(path|circle|ellipse|line|polyline|polygon|text|rect|use)\b/gi) ?? []).length
}

/** Raw colours in a drawing (it is coloured with currentColor or the theme's variables). */
export function rawColors(svg: string): string[] {
  return [...new Set(svg.match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/g) ?? [])]
}

/**
 * A drawing that shows almost nothing where it is drawn (Qooler's variety test, 2026-11-29: a 2100-wide viewBox of 1px
 * lines on a full ground rect): every stroke under about 1.6px once scaled to `width`, and fewer than three filled marks.
 */
export function faint(svg: string, width = 1280): boolean {
  const box = /viewBox\s*=\s*["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/i.exec(svg)
  if (!box) return false
  const vw = Number(box[1])
  const vh = Number(box[2])
  const k = width / Math.max(vw, 1)
  const strokes = [...svg.matchAll(/stroke-width\s*=\s*["']([\d.]+)/gi)].map((x) => Number(x[1]))
  let filled = 0
  for (const el of svg.matchAll(/<(path|circle|ellipse|polygon|rect)\b([^>]*)>/gi)) {
    const attrs = el[2]
    if (/fill\s*=\s*["']none/i.test(attrs)) continue
    if (el[1].toLowerCase() === "rect") {
      const w = /\bwidth\s*=\s*["']([\d.]+)/i.exec(attrs)
      const h = /\bheight\s*=\s*["']([\d.]+)/i.exec(attrs)
      if (w && h && Number(w[1]) >= vw * 0.9 && Number(h[1]) >= vh * 0.9) continue // the ground, not a mark
    }
    filled += 1
  }
  return filled < 3 && (strokes.length === 0 || Math.max(...strokes) * k < 1.6)
}
