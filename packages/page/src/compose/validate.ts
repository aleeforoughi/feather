// The composition grammar's validator: a composed block's tree, the page's components and assets in, every issue out
// by JSON pointer. Reads spec.ts, so a kind is described once. Deterministic, no dependencies, no DOM.
//
// What has one right answer is a floor the renderer keeps (one primary action, 44px targets, words above pictures,
// three columns for words, heading levels): those are never errors. What needs the writer's judgement is an error
// here, by pointer, so the writer can repair that node.
import { ART_COLORS, KINDS, LARGE_ROLES, LIMITS, ROLE_MAX, SCENE_PRESETS, USE_KIND, type KindSpec, type PropSpec, type TextRole } from "./spec"
import { cleanSvg, faint, marks, rawColors } from "./svg"

export type ComposeIssueCode =
  | "unknown-kind"
  | "unknown-field"
  | "type"
  | "missing"
  | "too-long"
  | "too-few"
  | "too-many"
  | "too-deep"
  | "raw-value"
  | "bad-span"
  | "bad-svg"
  | "bad-href"
  | "bad-media"
  | "placeholder"
  | "unknown-component"
  | "unfilled-slot"
  | "unknown-asset"
  | "unknown-anchor"
  | "misplaced"
  | "unsupported"
  | "cycle"

export interface ComposeIssue {
  path: string
  code: ComposeIssueCode
  message: string
}
type Add = (path: string, code: ComposeIssueCode, message: string) => void

const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v)
export const esc = (k: string | number) => String(k).replace(/~/g, "~0").replace(/\//g, "~1")

/** A grid span: "2/9", "1/-1", "3/span 4", " 2 / 9 ". Lines 1 to 13; -1 is the last. */
export const SPAN = /^\s*(1[0-3]|[1-9])\s*\/\s*(1[0-3]|[1-9]|-1|span\s+(1[0-2]|[1-9]))\s*$/
/** A row span: lines up to 13 too (a layout counts at most 12 rows), or open with -1. */
const RATIO = /^\s*\d{1,2}\s*:\s*\d{1,2}\s*$/
const FRACTIONS = /^\s*\d{1,2}(\s*:\s*\d{1,2}){0,5}\s*$/
/** A writer's slot or an asset: {name}, or {{name}} as a template engine escapes it. */
export const SLOT = /\{\{?\s*([A-Za-z_][\w-]*)\s*\}?\}/g
const SLOT_ONLY = /^\s*\{\{?\s*([A-Za-z_][\w-]*)\s*\}?\}\s*$/
/** Words a writer left unfilled: {name}, or [Client Name]. */
const PLACEHOLDER = /\{\{?\s*[A-Za-z_][\w-]*\s*\}?\}|\[[A-Z][A-Za-z .'-]{1,30}\]/
const RAW = /\d+(?:px|rem|em|vh|vw)\b|\d+%|#[0-9a-fA-F]{3,8}\b|\brgba?\(/
/** The names a component may carry: PascalCase. */
const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]{0,39}$/

/** A link a tree may carry (the page's rule): http(s), mailto, tel, a path, or an in-page anchor. Never javascript:. */
export function safeHref(v: string): boolean {
  if (/^\s*(javascript|data|vbscript):/i.test(v)) return false
  return /^(https?:\/\/|mailto:|tel:|#|\/(?!\/)|\.{1,2}\/|[A-Za-z0-9_-])/.test(v)
}
/** A media source: a path, an https URL, or a {slot}. */
export function safeMedia(v: string): boolean {
  if (SLOT_ONLY.test(v)) return true
  // A scheme other than https (http:, ftp:, blob:, file:, data:, javascript:…) is never a page's media.
  if (/^\s*[A-Za-z][A-Za-z0-9+.-]*:/.test(v) && !/^https:\/\//i.test(v)) return false
  return /^(https:\/\/|\/(?!\/)|\.{1,2}\/|[A-Za-z0-9_-])/.test(v)
}
/** The slot or asset a value names, when it is only that: "{hero_image}" → "hero_image". */
export function slotOf(v: unknown): string | null {
  if (typeof v !== "string") return null
  const m = SLOT_ONLY.exec(v)
  return m ? m[1] : null
}

/** The slots a component's tree names ({name} in any string), in order. */
export function slotsOf(tree: unknown): string[] {
  const out = new Set<string>()
  const walk = (v: unknown) => {
    if (typeof v === "string") for (const m of v.matchAll(SLOT)) out.add(m[1])
    else if (Array.isArray(v)) v.forEach(walk)
    else if (isObject(v)) Object.values(v).forEach(walk)
  }
  walk(tree)
  return [...out]
}

export interface ComposeContext {
  /** Where a note goes: something the renderer resolves as a floor (a part left out, a link not drawn), which the
   * writer may still want to fix. Notes never make a page invalid. */
  note?: Add
  components: Record<string, unknown>
  assets: Record<string, unknown>
  /** In-page anchors the trees link to, checked once every section id is known. */
  anchors: { path: string; id: string }[]
}

/** The page's components: at most 12, each named in PascalCase, each tree checked once (slots may stay {slot}). */
export function checkComponents(path: string, value: unknown, ctx: ComposeContext, add: Add) {
  if (!isObject(value)) return add(path, "type", "components is an object of PascalCase names to { slots, tree }")
  const names = Object.keys(value)
  if (names.length > LIMITS.components) add(path, "too-many", `at most ${LIMITS.components} components (this page has ${names.length})`)
  for (const name of names) {
    const at = `${path}/${esc(name)}`
    const c = value[name]
    if (!COMPONENT_NAME.test(name)) add(at, "type", "a component's name is PascalCase (ProductTile)")
    if (!isObject(c)) {
      add(at, "type", "a component is { slots, tree }")
      continue
    }
    for (const k of Object.keys(c)) if (!["slots", "tree", "about"].includes(k)) add(`${at}/${esc(k)}`, "unknown-field", `${k} is not a component field (slots, tree, about)`)
    if (c.about !== undefined && (typeof c.about !== "string" || [...c.about].length > 200)) add(`${at}/about`, "type", "about is one line of text (at most 200 characters)")
    if (c.slots !== undefined) {
      if (!Array.isArray(c.slots) || c.slots.some((s) => typeof s !== "string" || !/^[A-Za-z_][\w-]*$/.test(s))) add(`${at}/slots`, "type", "slots is a list of slot names (letters, digits, _ and -)")
      else if (c.slots.length > LIMITS.slots) add(`${at}/slots`, "too-many", `at most ${LIMITS.slots} slots`)
    }
    if (!isObject(c.tree)) {
      add(`${at}/tree`, "missing", "a component needs its tree")
      continue
    }
    checkTree(`${at}/tree`, c.tree, ctx, add, { component: name })
  }
  // A component may use another, never itself through any path.
  for (const name of names) {
    const seen = new Set<string>()
    const visit = (n: string): boolean => {
      if (seen.has(n)) return n === name
      seen.add(n)
      const tree = isObject(value[n]) ? (value[n] as Record<string, unknown>).tree : undefined
      return usesOf(tree).some((u) => u === name || (u in value && visit(u)))
    }
    if (usesOf(isObject(value[name]) ? (value[name] as Record<string, unknown>).tree : undefined).some((u) => u === name || (u in value && visit(u)))) {
      add(`${path}/${esc(name)}/tree`, "cycle", `${name} uses itself (through a use); a component cannot hold itself`)
    }
  }
}

function usesOf(tree: unknown): string[] {
  const out: string[] = []
  const walk = (n: unknown) => {
    if (!isObject(n)) return
    if (n.kind === "use" && typeof n.component === "string") out.push(n.component)
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  walk(tree)
  return out
}

/** The page's assets: names to media, referenced from trees as {name}. */
export function checkAssets(path: string, value: unknown, add: Add) {
  if (!isObject(value)) return add(path, "type", "assets is an object of names to media ({ src, alt, poster, film })")
  for (const [name, a] of Object.entries(value)) {
    const at = `${path}/${esc(name)}`
    if (!/^[A-Za-z_][\w-]{0,39}$/.test(name)) add(at, "type", "an asset's name is a word (hero_image)")
    const src = typeof a === "string" ? a : isObject(a) ? a.src : undefined
    if (typeof src !== "string" || !safeMedia(src) || slotOf(src)) {
      add(isObject(a) ? `${at}/src` : at, "bad-media", "an asset is a path or an https URL, or { src, alt, poster, film }")
      continue
    }
    if (!isObject(a)) continue
    for (const k of Object.keys(a)) if (!["src", "alt", "poster", "film", "decorative", "sources"].includes(k)) add(`${at}/${esc(k)}`, "unknown-field", `${k} is not an asset field (src, alt, poster, film, decorative, sources)`)
    for (const k of ["poster", "film"]) if (a[k] !== undefined && (typeof a[k] !== "string" || !safeMedia(a[k] as string) || slotOf(a[k]))) add(`${at}/${k}`, "bad-media", `${k} is a path or an https URL`)
    if (a.alt !== undefined && typeof a.alt !== "string") add(`${at}/alt`, "type", "alt is text")
  }
}

interface TreeOptions {
  /** Checking a component's own tree: its slots may stay {slot}. */
  component?: string
}

/**
 * A composed tree. Issues are reported under `path`; the page validator calls this for every composed block and every
 * component, and checks the anchors it collects in `ctx` once all ids are known.
 */
export function checkTree(path: string, tree: unknown, ctx: ComposeContext, add: Add, opts: TreeOptions = {}) {
  const note: Add = ctx.note ?? (() => {})
  let nodes = 0
  let displays = 0
  const walk = (n: unknown, at: string, depth: number, parent: string | null) => {
    if (!isObject(n)) return add(at, "type", "a node is an object with a kind")
    nodes += 1
    const kind = n.kind
    const spec: KindSpec | undefined = typeof kind === "string" ? (kind === "use" ? USE_KIND : KINDS[kind]) : undefined
    if (!spec) return add(`${at}/kind`, "unknown-kind", `"${String(kind)}" is not a kind of feather.compose/0 (${[...Object.keys(KINDS), "use"].join(", ")})`)
    if (depth === LIMITS.depth + 1) add(at, "too-deep", `deeper than ${LIMITS.depth} levels; remove a wrapper`)
    for (const [prop, v] of Object.entries(n)) {
      if (prop === "kind" || prop === "children") continue
      const p = spec.props[prop]
      if (!p) {
        add(`${at}/${esc(prop)}`, "unknown-field", `${prop} is not a ${kind} prop${Object.keys(spec.props).length ? ` (${Object.keys(spec.props).join(", ")})` : ""}`)
        continue
      }
      checkProp(`${at}/${esc(prop)}`, v, p.spec, add, opts)
    }
    const kids = n.children
    if (kids !== undefined && !Array.isArray(kids)) add(`${at}/children`, "type", "children is a list of nodes")
    const list = Array.isArray(kids) ? kids : []
    if (spec.holds === "leaf" && list.length) add(`${at}/children`, "unsupported", `a ${kind} holds no children`)
    if (spec.holds !== "leaf" && spec.min && list.length < spec.min) note(list.length ? `${at}/children` : at, "too-few", list.length ? `a ${kind} holds at least ${spec.min} (drawn as written)` : `an empty ${kind} draws nothing`)
    if (spec.holds === "places") list.forEach((c, i) => isObject(c) && c.kind !== "place" && add(`${at}/children/${i}`, "misplaced", "every child of a layout is a place (put each piece where it goes: col, row)"))
    if (spec.holds === "panes") list.forEach((c, i) => isObject(c) && c.kind !== "pane" && add(`${at}/children/${i}`, "misplaced", "every child of tabs is a pane (its label is its tab)"))
    if (kind === "place" && parent !== "layout") add(at, "misplaced", "a place sits directly in a layout")
    if (kind === "pane" && parent !== "tabs") add(at, "misplaced", "a pane sits directly in tabs")
    checkKind(at, n, kind as string, add, note, ctx, opts)
    if (kind === "text" && n.role === "display") displays += 1
    list.forEach((c, i) => walk(c, `${at}/children/${i}`, depth + 1, kind as string))
  }
  walk(tree, path, 1, null)
  if (nodes > LIMITS.nodes) add(path, "too-many", `${nodes} nodes; a section holds at most ${LIMITS.nodes} (make the repeated part a component)`)
  if (displays > 1) note(path, "too-many", `${displays} display texts; one a section reads best (the others take the section's next heading level)`)
}

function checkProp(at: string, v: unknown, spec: PropSpec, add: Add, opts: TreeOptions) {
  const slotted = opts.component !== undefined && typeof v === "string" && SLOT_ONLY.test(v)
  switch (spec.kind) {
    case "enum":
      if (!spec.values.includes(v as string | number)) {
        if (typeof v === "string" && RAW.test(v)) add(at, "raw-value", `raw values are not allowed; use one of ${spec.values.join(", ")}`)
        else add(at, "type", `expected one of ${spec.values.join(", ")}`)
      }
      return
    case "text":
      if (typeof v !== "string") return add(at, "type", "expected text")
      if (spec.max && [...v].length > spec.max) add(at, "too-long", `at most ${spec.max} characters`)
      return
    case "int":
      if (typeof v !== "number" || !Number.isInteger(v) || v < spec.min || v > spec.max) add(at, "type", `expected a whole number from ${spec.min} to ${spec.max}`)
      return
    case "bool":
      if (typeof v !== "boolean") add(at, "type", "expected true or false")
      return
    case "span":
      if (typeof v !== "string" || !SPAN.test(v)) add(at, typeof v === "string" && RAW.test(v) ? "raw-value" : "bad-span", 'write it as start/end on the 12 columns ("2/9", "1/-1") or "3/span 4"')
      return
    case "ratio":
      if (typeof v !== "string" || !RATIO.test(v)) add(at, "type", 'write it as two whole numbers, "5:7"')
      return
    case "rows":
      if (!(v === "auto" || (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 12))) add(at, "type", 'rows is a count from 1 to 12, or "auto"')
      return
    case "columns": {
      const one = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 6) || (typeof x === "string" && (/^\s*[1-6]\s*$/.test(x) || FRACTIONS.test(x)))
      if (isObject(v)) {
        for (const [k, x] of Object.entries(v)) {
          if (!["phone", "tablet", "desktop"].includes(k)) add(`${at}/${esc(k)}`, "unknown-field", "columns are given for phone, tablet and desktop")
          else if (!one(x)) add(`${at}/${k}`, "type", 'a count from 1 to 6, or fractions ("1:2")')
        }
      } else if (!one(v)) add(at, "type", 'columns is a count from 1 to 6, fractions ("1:2"), or { phone, tablet, desktop }')
      return
    }
    case "media":
      if (typeof v !== "string" || (!slotted && !safeMedia(v))) add(at, "bad-media", "a path, an https URL, or {asset}")
      return
    case "href":
      if (typeof v !== "string" || (!slotted && !safeHref(v))) add(at, "bad-href", "a link is http(s), mailto:, tel:, a path or an anchor (#id)")
      return
    case "svg":
      if (typeof v !== "string") add(at, "type", "expected one inline <svg>")
      return
    case "component":
      if (typeof v !== "string") add(at, "type", "expected a component's name")
      return
    case "slots":
      if (!isObject(v)) return add(at, "type", "with is an object of slot names to their words")
      for (const [k, x] of Object.entries(v)) if (typeof x !== "string" && typeof x !== "number") add(`${at}/${esc(k)}`, "type", "a slot is filled with text")
      return
  }
}

function checkKind(at: string, n: Record<string, unknown>, kind: string, add: Add, note: Add, ctx: ComposeContext, opts: TreeOptions) {
  const inComponent = opts.component !== undefined
  const placeholder = (v: unknown) => typeof v === "string" && PLACEHOLDER.test(v)
  const asset = (prop: string) => {
    const name = slotOf(n[prop])
    if (name && !inComponent && !(name in ctx.assets)) add(`${at}/${prop}`, "unknown-asset", `{${name}} is not an asset of the page; add it to page.assets, or give the path`)
  }
  switch (kind) {
    case "text": {
      const role = (typeof n.role === "string" && n.role in ROLE_MAX ? n.role : "body") as TextRole
      const t = typeof n.text === "string" ? n.text : ""
      if (typeof n.text !== "string") add(`${at}/text`, "missing", "a text needs its words")
      else if (!t.trim()) add(`${at}/text`, "missing", "empty text")
      else if (!(inComponent && SLOT_ONLY.test(t)) && [...t].length > ROLE_MAX[role]) note(`${at}/text`, "too-long", `a ${role} reads best within ${ROLE_MAX[role]} characters (it is fitted, never cut)`)
      if (!inComponent && placeholder(t)) add(`${at}/text`, "placeholder", "unfilled placeholder in the words; write the real words")
      if (n.case === "upper" && role !== "eyebrow" && role !== "label") note(`${at}/case`, "unsupported", "capitals only for eyebrow and label (set as written)")
      if ((n.scale === "huge" || n.scale === "poster") && !LARGE_ROLES.includes(role)) note(`${at}/scale`, "unsupported", "only a display, title, figure or quote is set huge or as a poster (set at its role's size)")
      return
    }
    case "media":
    case "film": {
      if (n.src === undefined || n.src === "") add(at, "missing", `${kind === "film" ? "a film" : "media"} without a source is an empty box; give it src (or {hero_image}), or draw it as art`)
      asset("src")
      if (kind === "film") asset("poster")
      if (n.decorative !== true && !(typeof n.alt === "string" && n.alt.trim())) add(`${at}/alt`, "missing", `${kind} needs alt text, or decorative: true`)
      if (!inComponent && placeholder(n.alt)) add(`${at}/alt`, "placeholder", "unfilled placeholder in the alt text")
      return
    }
    case "art": {
      const svg = typeof n.svg === "string" ? n.svg : ""
      const clean = cleanSvg(svg, ART_COLORS)
      if (!clean) add(`${at}/svg`, "bad-svg", "draw it as one inline <svg> with a viewBox (shapes, paths and text only; no script, styles, images or outside links)")
      else if (marks(clean) < 3 || faint(clean)) add(`${at}/svg`, "bad-svg", "the drawing is almost empty at its size; draw the object the idea names with strokes and shapes that show at a phone's width")
      if (clean && rawColors(svg).length) add(`${at}/svg`, "raw-value", `colour it with currentColor or var(--ink), var(--accent), var(--primary), var(--muted), var(--surface), var(--bg) (found ${rawColors(svg).join(", ")})`)
      if (n.decorative !== true && !(typeof n.alt === "string" && n.alt.trim())) add(`${at}/alt`, "missing", "art needs alt text, or decorative: true")
      return
    }
    case "scene": {
      const type = typeof n.type === "string" ? n.type : "shader"
      const presets = (SCENE_PRESETS as Record<string, readonly string[]>)[type] ?? []
      if (typeof n.preset === "string" && !presets.includes(n.preset)) add(`${at}/preset`, "unsupported", presets.length ? `a ${type} scene takes the presets ${presets.join(", ")}` : `a ${type} scene has no presets`)
      if (type === "model" && n.model === undefined) add(`${at}/model`, "missing", "a model scene needs its model (a GLB)")
      if (type !== "model" && n.model !== undefined) add(`${at}/model`, "unsupported", "model is the model scene's")
      if (typeof n.model === "string" && !slotOf(n.model) && !/\.(?:glb|gltf)(?:[?#]|$)/i.test(n.model)) add(`${at}/model`, "bad-media", "a model is a GLB (or glTF) file")
      asset("poster")
      asset("model")
      return
    }
    case "mark":
      if (!(typeof n.text === "string" && n.text.trim()) && !(typeof n.src === "string" && n.src)) add(at, "missing", "a mark is its wordmark (text) or its logo (src, with text as its alt)")
      asset("src")
      return
    case "control": {
      const type = n.type ?? "action"
      const label = typeof n.label === "string" ? n.label.trim() : ""
      if ((type === "action" || type === "ask" || type === "language") && !label) add(`${at}/label`, "missing", `a${type === "ask" ? "n ask" : type === "action" ? "n action" : " language link"} needs its words`)
      if ((type === "action" || type === "language") && (typeof n.href !== "string" || !n.href)) add(`${at}/href`, "missing", `a${type === "action" ? "n action" : " language link"} needs href`)
      if (type === "language" && typeof n.lang !== "string") add(`${at}/lang`, "missing", "a language link says its language (lang: fr)")
      if (!inComponent && placeholder(label)) add(`${at}/label`, "placeholder", "unfilled placeholder in the label")
      if (!inComponent && typeof n.href === "string" && n.href.startsWith("#") && n.href.length > 1) ctx.anchors.push({ path: `${at}/href`, id: n.href.slice(1) })
      return
    }
    case "place":
      if (n.col === undefined) add(`${at}/col`, "missing", 'say its columns (col "2/9")')
      return
    case "pane":
      if (!(typeof n.label === "string" && n.label.trim())) add(`${at}/label`, "missing", "a pane needs its tab's words (label)")
      return
    case "use": {
      const name = n.component
      const comp = typeof name === "string" ? ctx.components[name] : undefined
      if (typeof name === "string" && !isObject(comp)) return add(`${at}/component`, "unknown-component", `no component named ${name} in page.components`)
      if (!isObject(comp)) return
      const given = isObject(n.with) ? n.with : {}
      const want = slotsOf(comp.tree).filter((s) => !(s in ctx.assets))
      const missing = want.filter((s) => !String(given[s] ?? "").trim())
      if (!inComponent && missing.length) note(`${at}/with`, "unfilled-slot", `${name} is used without ${missing.join(", ")}; the part that slot fills is left out`)
      if (inComponent) return
      for (const [slot, v] of Object.entries(given)) {
        const value = String(v)
        if (placeholder(value) && !slotOf(value)) add(`${at}/with/${esc(slot)}`, "placeholder", "unfilled placeholder in the words")
        // The words a slot fills must fit the role of every text it lands in.
        for (const role of rolesOfSlot(comp.tree, slot)) {
          if ([...value].length > ROLE_MAX[role]) note(`${at}/with/${esc(slot)}`, "too-long", `${slot} fills a ${role}, which reads best within ${ROLE_MAX[role]} characters`)
        }
        const asAsset = slotOf(value)
        if (asAsset && !(asAsset in ctx.assets)) add(`${at}/with/${esc(slot)}`, "unknown-asset", `{${asAsset}} is not an asset of the page`)
        if (mediaSlot(comp.tree, slot) && !asAsset && !safeMedia(value)) add(`${at}/with/${esc(slot)}`, "bad-media", "this slot fills a picture: a path, an https URL or {asset}")
        if (hrefSlot(comp.tree, slot) && !safeHref(value)) add(`${at}/with/${esc(slot)}`, "bad-href", "this slot fills a link")
        if (hrefSlot(comp.tree, slot) && value.startsWith("#") && value.length > 1) ctx.anchors.push({ path: `${at}/with/${esc(slot)}`, id: value.slice(1) })
      }
      return
    }
  }
}

/** The roles of the text nodes a slot fills (whole or in part) in a component's tree. */
function rolesOfSlot(tree: unknown, slot: string): TextRole[] {
  const out = new Set<TextRole>()
  const re = new RegExp(`\\{\\{?\\s*${slot.replace(/[-]/g, "\\-")}\\s*\\}?\\}`)
  const walk = (n: unknown) => {
    if (!isObject(n)) return
    if (n.kind === "text" && typeof n.text === "string" && re.test(n.text) && typeof n.role === "string" && n.role in ROLE_MAX) {
      // Only a slot that is the whole text is held to the role's length; words around it are the component's.
      if (SLOT_ONLY.test(n.text)) out.add(n.role as TextRole)
    }
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  walk(tree)
  return [...out]
}

const propSlot = (tree: unknown, slot: string, kinds: string[], props: string[]): boolean => {
  let hit = false
  const walk = (n: unknown) => {
    if (!isObject(n) || hit) return
    if (kinds.includes(String(n.kind)) && props.some((p) => slotOf(n[p]) === slot)) hit = true
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  walk(tree)
  return hit
}
const mediaSlot = (tree: unknown, slot: string) => propSlot(tree, slot, ["media", "film", "mark", "scene"], ["src", "poster", "model"])
const hrefSlot = (tree: unknown, slot: string) => propSlot(tree, slot, ["control", "mark"], ["href"])
