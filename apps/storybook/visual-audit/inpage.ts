// The measurements, run inside the page. `install(consts)` is serialized by Playwright and evaluated in the browser,
// so it must stay self-contained: no imports, no references to anything outside its own body. It defines
// `window.__audit`, whose methods return plain failure objects.
//
// Methods that matter for how the gate cannot be fooled:
// - Hit areas (targets.size) are the union of the element's border box and its ::before / ::after boxes, computed from
//   their resolved inset, size, margin and translate / transform. A pseudo box counts only if it has content, is
//   absolutely positioned, has pointer-events other than none and is not clipped by an overflow ancestor (the
//   element itself included). Each side an extension reaches is then confirmed with elementsFromPoint, one pixel inside
//   the outer edge at that side's midpoint: if another element is on top there, that side does not count. A point
//   outside the viewport cannot be tested and is trusted. The result is a bounding union, not an L-shaped region.
// - Layout shift compares every box (scroll-compensated, with transforms neutralized, so a 1px hover lift or a press
//   scale, which section 10 allows, is not counted) before and after each hover and focus. Elements that did not exist
//   before the interaction (a tooltip) are ignored.
// - Elements that are screen-reader-only (1 x 1, clipped) or hidden inputs are skipped everywhere: they have no box.

export interface Consts {
  controlSlots: string[]
  controlHeights: number[]
  regionInsets: Record<string, Record<string, [number, number, number, number]>>
  sizeHeights: Record<string, number>
  interactive: string
  target: number
  typeSizes: number[]
  weights: number[]
  lineGrid: number
  iconSizes: number[]
  borderWidths: number[]
  focus: { width: number; offset: number }
}

export interface StaticOpts {
  density: string
  expectedHeight: number
  /** Minimum rounded corner in CSS pixels. */
  radiusStep: number
  /** The control height of each density: an element inside a nearer [data-density] (a plan's own) follows it. */
  densityHeights: Record<string, number>
  radii: number[]
  durations: number[]
  /** The theme's one curve (its --ease-standard). */
  curve: string
}

export interface Failure {
  rule: string
  property: string
  /** Properties named by the failure, for the exceptions file (pixels.whole lists each offending one). */
  properties?: string[]
  slot: string
  selector: string
  expected: string
  actual: string
}

export interface InteractiveRef {
  id: number
  slot: string
  selector: string
}

export interface AuditApi {
  setDensity(density: string): void
  settle(): Promise<void>
  static(o: StaticOpts): Failure[]
  motion(o: StaticOpts): Failure[]
  reduced(): Failure[]
  interactive(): InteractiveRef[]
  prepare(id: number): { x: number; y: number } | null
  baseline(): void
  compare(rule: string, triggerId: number | null): Failure[]
  focusCheck(): { end: boolean; failures: Failure[] }
  focusById(id: number): boolean
  blur(): void
}

declare global {
  interface Window {
    __audit?: AuditApi
  }
}

export function install(c: Consts): void {
  const SKIP = new Set(["SCRIPT", "STYLE", "LINK", "META", "NOSCRIPT", "TEMPLATE", "HEAD", "TITLE"])
  const ids = new Map<Element, number>()
  const byId = new Map<number, Element>()
  let nextId = 1
  const idOf = (el: Element): number => {
    let id = ids.get(el)
    if (id === undefined) {
      id = nextId++
      ids.set(el, id)
      byId.set(id, el)
    }
    return id
  }
  const cs = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo)
  const px = (v: string): number => parseFloat(v)
  /** The offset label-centred takes back, in px: 0 without it. */
  const lift = (s: CSSStyleDeclaration): number => {
    const em = /^(-?[\d.]+)em$/.exec(s.getPropertyValue("--lift").trim())
    return em ? Math.abs(Number(em[1]) * parseFloat(s.fontSize)) : 0
  }
  const near = (a: number, b: number, t = 0.01) => Math.abs(a - b) <= t
  const f2 = (n: number) => String(Math.round(n * 100) / 100)
  // Feather's card inset is measured from the outer edge, including
  // the stroke. Other regions retain their own density contract.
  const cardOwner = (el: Element) => el.matches('[data-slot="attention-card"]') ? el :
    el.hasAttribute("data-region") && el.parentElement?.matches('[data-slot="card"], [data-slot="form-group"], .group\\/card') ? el.parentElement : null
  const atomGap = { tight: 4, regular: 8, relaxed: 12, wide: 16 } as const
  /** A computed colour's alpha, whichever syntax the browser writes it in. */
  const alpha = (v: string) => {
    if (v === "transparent") return 0
    const m = /\/\s*([\d.]+)(%?)\s*\)$|^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/.exec(v)
    return m ? (m[2] === "%" ? Number(m[1]) / 100 : Number(m[1] ?? m[3])) : 1
  }
  const inList = (n: number, list: number[], t = 0.01) => list.some((x) => near(n, x, t))

  function splitTop(s: string): string[] {
    const out: string[] = []
    let depth = 0
    let cur = ""
    for (const ch of s) {
      if (ch === "(") depth++
      if (ch === ")") depth--
      if (ch === "," && depth === 0) {
        out.push(cur.trim())
        cur = ""
      } else cur += ch
    }
    if (cur.trim()) out.push(cur.trim())
    return out
  }
  function times(s: string): number[] {
    return s.split(",").map((t) => {
      const v = t.trim()
      return v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000
    })
  }

  const rect = (el: Element) => el.getBoundingClientRect()
  function srOnly(el: Element): boolean {
    const r = rect(el)
    const s = cs(el)
    if ((r.width <= 1.01 && r.height <= 1.01) && (s.position === "absolute" || s.position === "fixed")) return true
    if (s.clip === "rect(0px, 0px, 0px, 0px)" || s.clipPath === "inset(50%)") return true
    return el.matches('input[aria-hidden="true"]')
  }
  function rendered(el: Element): boolean {
    const r = rect(el)
    if (r.width <= 0 || r.height <= 0) return false
    const s = cs(el)
    return s.visibility !== "hidden" && s.display !== "none"
  }
  const vis = (el: Element) => rendered(el) && !srOnly(el)
  function all(): Element[] {
    return Array.from(document.body.querySelectorAll("*")).filter(
      (el) => !SKIP.has(el.tagName) && !(el instanceof SVGElement && !(el instanceof SVGSVGElement)) && !el.closest("#storybook-docs"),
    )
  }
  const visible = () => all().filter(vis)

  function segment(el: Element): string {
    let s = el.tagName.toLowerCase()
    const slot = el.getAttribute("data-slot")
    if (slot) s += `[data-slot=${slot}]`
    else if (el.id) s += `#${el.id}`
    else if (typeof el.className === "string" && el.className.trim()) s += `.${el.className.trim().split(/\s+/)[0]}`
    const p = el.parentElement
    if (p) {
      const same = Array.from(p.children).filter((x) => x.tagName === el.tagName)
      if (same.length > 1) s += `:nth-of-type(${same.indexOf(el) + 1})`
    }
    return s
  }
  function selector(el: Element): string {
    const parts: string[] = []
    let cur: Element | null = el
    for (let i = 0; i < 3 && cur && cur !== document.body; i++) {
      parts.unshift(segment(cur))
      cur = cur.parentElement
    }
    return parts.join(" > ")
  }
  function slotOf(el: Element): string {
    const own = el.getAttribute("data-slot")
    if (own) return own
    const up = el.closest("[data-slot]")
    return up ? `~${up.getAttribute("data-slot")}` : "(none)"
  }
  const make = (rule: string, property: string, el: Element, expected: string, actual: string, suffix = ""): Failure => ({
    rule,
    property,
    slot: slotOf(el),
    selector: selector(el) + suffix,
    expected,
    actual,
  })

  function ownText(el: Element): boolean {
    for (const n of Array.from(el.childNodes)) if (n.nodeType === 3 && (n.textContent ?? "").trim()) return true
    return false
  }
  function srWithin(start: Element, stop: Element): boolean {
    for (let cur: Element | null = start; cur; cur = cur.parentElement) {
      if (srOnly(cur)) return true
      if (cur === stop) break
    }
    return false
  }
  function visibleText(el: Element): string {
    let s = ""
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = (n.textContent ?? "").trim()
      if (!t) continue
      const p = n.parentElement
      if (p && srWithin(p, el)) continue
      s += t
    }
    return s
  }

  // ---- controls -----------------------------------------------------------------------------------------------
  const TEXT_INPUT = /^(checkbox|radio|range|file|hidden|color|image|button|submit|reset)$/
  function isControl(el: Element): boolean {
    const slot = el.getAttribute("data-slot")
    if (el instanceof HTMLInputElement && TEXT_INPUT.test(el.type)) return false
    if (slot) return c.controlSlots.includes(slot)
    if (el.matches("button, select")) return true
    return el instanceof HTMLInputElement
  }
  const isIconOnly = (el: Element) => !(el instanceof HTMLInputElement) && !(el instanceof HTMLSelectElement) && visibleText(el) === ""

  // ---- radius -------------------------------------------------------------------------------------------------
  const CORNERS = ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"] as const
  interface Corner {
    px: number
    pct: number | null
  }
  function corners(el: Element): Corner[] {
    const s = cs(el)
    return CORNERS.map((k) => {
      const tok = (s[k] || "0px").split(" ")[0]
      return tok.endsWith("%") ? { px: 0, pct: parseFloat(tok) } : { px: parseFloat(tok) || 0, pct: null }
    })
  }
  const isFull = (k: Corner) => (k.pct !== null ? k.pct >= 50 : k.px >= 9999)
  const fmtCorner = (k: Corner) => (k.pct !== null ? `${f2(k.pct)}%` : k.px >= 9999 ? "full" : `${f2(k.px)}px`)

  // ---- icons --------------------------------------------------------------------------------------------------
  const ICON = 'svg.lucide, svg[class*="lucide"], svg[data-slot="icon"], [data-slot="icon"]'
  const isIcon = (el: Element) => el.matches(ICON)

  // ---- hit area -----------------------------------------------------------------------------------------------
  interface Box {
    l: number
    t: number
    r: number
    b: number
  }
  const boxOfRect = (r: DOMRect): Box => ({ l: r.left, t: r.top, r: r.right, b: r.bottom })
  /** A visible surface: something with a border, a background or a shadow, whose corner a person can see. */
  function isSurface(el: Element): boolean {
    const s = cs(el)
    const border = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].some((w) => px(w) > 0)
    const bg = s.backgroundColor !== "transparent" && !/rgba?\([^)]*,\s*0\)$/.test(s.backgroundColor) && s.backgroundColor !== "rgba(0, 0, 0, 0)"
    return border || bg || (s.boxShadow !== "none" && s.boxShadow !== "")
  }

  function padBox(el: Element): Box {
    const r = rect(el)
    const s = cs(el)
    return { l: r.left + px(s.borderLeftWidth), t: r.top + px(s.borderTopWidth), r: r.right - px(s.borderRightWidth), b: r.bottom - px(s.borderBottomWidth) }
  }
  function containingBlock(el: Element): Box {
    for (let cur: Element | null = el; cur; cur = cur.parentElement) {
      const s = cs(cur)
      if (s.position !== "static" || (s.transform && s.transform !== "none") || (s.translate && s.translate !== "none") || /paint|layout|strict|content/.test(s.contain) || (s.filter && s.filter !== "none")) return padBox(cur)
    }
    return { l: -window.scrollX, t: -window.scrollY, r: -window.scrollX + document.documentElement.clientWidth, b: -window.scrollY + document.documentElement.clientHeight }
  }
  function pseudoBox(el: Element, which: "::before" | "::after"): Box | null {
    const s = cs(el, which)
    if (!s.content || s.content === "none" || s.content === "normal" || s.display === "none" || s.pointerEvents === "none") return null
    if (s.position !== "absolute" && s.position !== "fixed") return null
    const w = px(s.width)
    const h = px(s.height)
    if (!Number.isFinite(w) || !Number.isFinite(h)) return null
    const cb: Box =
      s.position === "fixed" ? { l: 0, t: 0, r: document.documentElement.clientWidth, b: document.documentElement.clientHeight } : containingBlock(el)
    const mL = px(s.marginLeft) || 0
    const mR = px(s.marginRight) || 0
    const mT = px(s.marginTop) || 0
    const mB = px(s.marginBottom) || 0
    let x: number
    let y: number
    if (s.left !== "auto") x = cb.l + px(s.left) + mL
    else if (s.right !== "auto") x = cb.r - px(s.right) - mR - w
    else return null
    if (s.top !== "auto") y = cb.t + px(s.top) + mT
    else if (s.bottom !== "auto") y = cb.b - px(s.bottom) - mB - h
    else return null
    // translate (individual property, percentages of the box) and transform (matrix).
    let tx = 0
    let ty = 0
    if (s.translate && s.translate !== "none") {
      const [a, b = "0px"] = s.translate.split(" ")
      tx = a.endsWith("%") ? (parseFloat(a) / 100) * w : parseFloat(a)
      ty = b.endsWith("%") ? (parseFloat(b) / 100) * h : parseFloat(b)
    }
    let box: Box = { l: x + tx, t: y + ty, r: x + tx + w, b: y + ty + h }
    if (s.transform && s.transform !== "none") {
      const m = new DOMMatrixReadOnly(s.transform)
      const [ox, oy] = s.transformOrigin.split(" ").map(parseFloat)
      const pts = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ].map(([px0, py0]) => {
        const p = m.transformPoint(new DOMPoint(px0 - ox, py0 - oy))
        return [box.l + p.x + ox, box.t + p.y + oy]
      })
      box = { l: Math.min(...pts.map((p) => p[0])), r: Math.max(...pts.map((p) => p[0])), t: Math.min(...pts.map((p) => p[1])), b: Math.max(...pts.map((p) => p[1])) }
    }
    return box
  }
  function clipByOverflow(el: Element, box: Box): Box {
    let out = box
    for (let cur: Element | null = el; cur && cur !== document.documentElement; cur = cur.parentElement) {
      const s = cs(cur)
      if (s.overflowX !== "visible" || s.overflowY !== "visible") {
        const p = padBox(cur)
        out = {
          l: s.overflowX !== "visible" ? Math.max(out.l, p.l) : out.l,
          r: s.overflowX !== "visible" ? Math.min(out.r, p.r) : out.r,
          t: s.overflowY !== "visible" ? Math.max(out.t, p.t) : out.t,
          b: s.overflowY !== "visible" ? Math.min(out.b, p.b) : out.b,
        }
      }
    }
    return out
  }
  function hits(el: Element, x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) return true
    const top = document.elementsFromPoint(x, y)[0]
    return !!top && (top === el || el.contains(top))
  }
  function hitArea(el: Element): Box {
    const own = boxOfRect(rect(el))
    const u: Box = { ...own }
    for (const which of ["::before", "::after"] as const) {
      const raw = pseudoBox(el, which)
      if (!raw) continue
      const p = clipByOverflow(el, raw)
      if (p.r <= p.l || p.b <= p.t) continue
      const midX = (p.l + p.r) / 2
      const midY = (p.t + p.b) / 2
      if (p.l < own.l - 0.01 && hits(el, p.l + 1, midY)) u.l = Math.min(u.l, p.l)
      if (p.r > own.r + 0.01 && hits(el, p.r - 1, midY)) u.r = Math.max(u.r, p.r)
      if (p.t < own.t - 0.01 && hits(el, midX, p.t + 1)) u.t = Math.min(u.t, p.t)
      if (p.b > own.b + 0.01 && hits(el, midX, p.b - 1)) u.b = Math.max(u.b, p.b)
    }
    return u
  }

  // ---- layout snapshots ---------------------------------------------------------------------------------------
  /** The density that governs an element: the nearest [data-density] above it, else the page's. */
  function densityOf(el: Element, o: StaticOpts): { name: string; height: number } {
    const name = el.closest("[data-density]")?.getAttribute("data-density") ?? o.density
    return { name, height: o.densityHeights[name] ?? o.expectedHeight }
  }

  /** How many lines of text an element's content occupies (distinct line boxes). */
  function lines(el: Element): number {
    const range = document.createRange()
    range.selectNodeContents(el)
    const tops = new Set<number>()
    for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) tops.add(Math.round(r.top))
    // Rects of nested inline boxes share a line's top within a few pixels; group them.
    const sorted = [...tops].sort((a, b) => a - b)
    let count = 0
    let last = -Infinity
    for (const t of sorted) {
      if (t - last > 4) count++
      last = t
    }
    return count
  }

  type Snap = [number, number, number, number]
  let base = new Map<Element, Snap>()
  function snapshot(): Map<Element, Snap> {
    const style = document.createElement("style")
    style.textContent = "*,*::before,*::after{transform:none!important;translate:none!important;scale:none!important;rotate:none!important}"
    document.head.appendChild(style)
    const out = new Map<Element, Snap>()
    for (const el of all()) {
      const r = rect(el)
      // An element that is not rendered (display:none, or inside one: a hidden Storybook overlay) has no box; scroll
      // compensation would invent a movement for it.
      if (el.getClientRects().length === 0) continue
      let sx = 0
      let sy = 0
      // Scroll inside a fixed dialog still moves its contents. Only scrolling
      // above the fixed ancestor leaves the element in the same place.
      if (cs(el).position !== "fixed") {
        for (let p: Element | null = el.parentElement; p; p = p.parentElement) {
          sx += p.scrollLeft
          sy += p.scrollTop
          if (cs(p).position === "fixed") break
        }
      }
      out.set(el, [r.x + sx, r.y + sy, r.width, r.height])
    }
    style.remove()
    return out
  }

  // ---- focus ring ---------------------------------------------------------------------------------------------
  function ringOk(el: Element): { ok: boolean; actual: string } {
    const s = cs(el)
    const ow = px(s.outlineWidth)
    const oo = px(s.outlineOffset)
    const outline = alpha(s.outlineColor) > 0 && s.outlineStyle !== "none" && near(ow, c.focus.width) && (near(oo, c.focus.offset) || near(oo, -c.focus.width))
    const layers = splitTop(s.boxShadow === "none" ? "" : s.boxShadow).map((l) => {
      const inset = /\binset\b/.test(l)
      const nums = l.replace(/(rgba?|hsla?|oklch|oklab|lab|lch|color|color-mix)\([^)]*(\([^)]*\)[^)]*)*\)/g, "").match(/-?[\d.]+px/g) ?? []
      const [x = 0, y = 0, blur = 0, spread = 0] = nums.map(parseFloat)
      return { inset, x, y, blur, spread }
    })
    const flat = layers.filter((l) => !l.inset && l.x === 0 && l.y === 0 && l.blur === 0)
    const ring = flat.some((l) => near(l.spread, c.focus.width)) || (flat.some((l) => near(l.spread, c.focus.offset)) && flat.some((l) => near(l.spread, c.focus.offset + c.focus.width)))
    return { ok: outline || ring, actual: `outline ${s.outlineStyle} ${f2(ow)}px offset ${f2(oo)}px; box-shadow ${s.boxShadow}` }
  }

  const settle = () => new Promise<void>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res())))
  const visited = new Set<Element>()
  /** Focus eases in, so it is judged where it ends, not on the way. */
  const arrive = () => { for (const a of document.getAnimations()) if (a instanceof CSSTransition) a.finish() }
  /** What an element wears on its edge. Compared with how it rested, it says whether focus lit it. */
  let worn = new Map<Element, string>()
  function edge(el: Element): string {
    const s = cs(el)
    const outline = s.outlineStyle !== "none" && px(s.outlineWidth) > 0 && alpha(s.outlineColor) > 0 ? `${s.outlineColor} ${s.outlineWidth} ${s.outlineOffset}` : "none"
    return [outline, s.boxShadow, s.borderTopColor, s.borderTopWidth].join("|")
  }

  const api: AuditApi = {
    setDensity(d) {
      for (const el of [document.documentElement, document.body, document.getElementById("storybook-root")]) el?.setAttribute("data-density", d)
    },
    settle,

    static(o) {
      const out: Failure[] = []
      const els = visible()

      // 1. controls
      const controls = els.filter(isControl)
      for (const el of controls) {
        const r = rect(el)
        const size = el.getAttribute("data-size")
        const fixed = size && size !== "default" ? c.sizeHeights[size] : undefined
        const local = densityOf(el, o)
        const want = fixed ?? local.height
        const why = fixed !== undefined ? `data-size=${size}` : `density ${local.name}`
        // A control whose label wraps grows instead of clipping: its height is then a minimum (visual-system.md §3).
        if (lines(el) > 1) {
          if (r.height < want - 0.1) out.push(make("controls.height", "height", el, `>= ${want}px (${why}, wrapped label)`, `${f2(r.height)}px`))
        } else if (!inList(r.height, c.controlHeights)) out.push(make("controls.height", "height", el, `${c.controlHeights.join(" | ")} (${why}: ${want})`, `${f2(r.height)}px`))
        else if (!near(r.height, want)) out.push(make("controls.height", "height", el, `${want}px (${why})`, `${f2(r.height)}px`))
        if (isIconOnly(el) && !near(r.width, r.height)) out.push(make("controls.square", "width", el, "square (width = height)", `${f2(r.width)} x ${f2(r.height)}px`))
      }
      const byParent = new Map<Element, Element[]>()
      for (const el of controls) {
        const p = el.parentElement
        if (p) byParent.set(p, [...(byParent.get(p) ?? []), el])
      }
      for (const group of byParent.values()) {
        const clusters: Element[][] = []
        for (const el of group) {
          const r = rect(el)
          const hit = clusters.filter((cl) => cl.some((o2) => Math.min(rect(o2).bottom, r.bottom) - Math.max(rect(o2).top, r.top) > 1))
          const merged = [el, ...hit.flat()]
          for (const h of hit) clusters.splice(clusters.indexOf(h), 1)
          clusters.push(merged)
        }
        for (const cl of clusters) {
          if (cl.length < 2) continue
          const hs = cl.map((e) => rect(e).height)
          if (Math.max(...hs) - Math.min(...hs) <= 0.01) continue
          const counts = new Map<number, number>()
          for (const h of hs) counts.set(Math.round(h * 100), (counts.get(Math.round(h * 100)) ?? 0) + 1)
          const mode = [...counts.entries()].sort((a, b) => b[1] - a[1] || Math.abs(a[0] / 100 - o.expectedHeight) - Math.abs(b[0] / 100 - o.expectedHeight))[0][0] / 100
          for (const e of cl) if (!near(rect(e).height, mode)) out.push(make("controls.row", "height", e, `${f2(mode)}px (its row)`, `${f2(rect(e).height)}px`))
        }
      }

      // 2. targets
      // A text-entry field cannot carry an extended hit area (an <input> has no ::after), so its target is its own box,
      // which must be at least the density's control height (visual-system.md section 3: tight is opt-in for pointer
      // surfaces; people who need large targets are routed to spacious by the composer).
      const textEntry = (el: Element) =>
        el instanceof HTMLTextAreaElement ||
        (el instanceof HTMLElement && el.isContentEditable) ||
        (el instanceof HTMLInputElement && !["button", "checkbox", "radio", "submit", "reset", "range", "color", "image", "hidden"].includes(el.type))
      // An element behind an open modal dialog (or under inert or aria-hidden) cannot be acted on right now, so it is
      // not a target until the dialog closes.
      const modal = [...document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], dialog[open]')].filter((d) => d.getClientRects().length > 0)
      const inert = (el: Element) => el.closest('[inert], [aria-hidden="true"]') !== null || (modal.length > 0 && !modal.some((d) => d.contains(el)))
      for (const el of els.filter((e) => e.matches(c.interactive) && !inert(e))) {
        const u = hitArea(el)
        const w = u.r - u.l
        const h = u.b - u.t
        const minH = textEntry(el) ? Math.min(c.target, densityOf(el, o).height) : c.target
        if (w < c.target - 0.1 || h < minH - 0.1) out.push(make("targets.size", "hit-area", el, `>= ${c.target} x ${f2(minH)}px`, `${f2(w)} x ${f2(h)}px`))
      }

      // 3. borders
      for (const el of els) {
        const s = cs(el)
        const sides = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].map(px)
        if (sides.some((w) => !inList(w, c.borderWidths))) out.push(make("borders.width", "border-width", el, "0 or 1px", `top/right/bottom/left ${sides.map((w) => `${f2(w)}px`).join(" ")}`))
      }

      // 4. type
      for (const el of els) {
        if (!(ownText(el) || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) continue
        const s = cs(el)
        const fs = px(s.fontSize)
        if (!inList(fs, c.typeSizes)) out.push(make("type.size", "font-size", el, c.typeSizes.join(" | ") + "px", s.fontSize))
        const fw = parseFloat(s.fontWeight)
        if (!inList(fw, c.weights)) out.push(make("type.weight", "font-weight", el, c.weights.join(" | "), s.fontWeight))
        const lh = px(s.lineHeight)
        if (s.lineHeight === "normal" || !Number.isFinite(lh) || !near(lh / c.lineGrid, Math.round(lh / c.lineGrid), 0.01 / c.lineGrid))
          out.push(make("type.line-height", "line-height", el, `a multiple of ${c.lineGrid}px`, s.lineHeight))
      }

      // 9a. fields: tips are the smallest text, a field's parts sit closer than the next field, marks and icons sit on
      // the first line of their words.
      const shown = (el: Element) => { const r = rect(el); return r.width > 1 && r.height > 1 && cs(el).visibility !== "hidden" }
      for (const el of els.filter((e) => e.matches('[data-slot$="-tip"], [data-slot$="-hint"], [data-slot="field-description"]') && shown(e)))
        if (px(cs(el).fontSize) > 12) out.push(make("type.tip", "font-size", el, "12px", cs(el).fontSize))
      const FIELD = '[data-slot="field"]:not([data-orientation="horizontal"]), [data-slot="form-group-field"]'
      for (const el of els.filter((e) => e.matches(FIELD) && shown(e))) {
        const next = el.nextElementSibling
        const parts = [...el.children].filter(shown).map(rect)
        const inner = Math.max(0, ...parts.slice(1).map((r, i) => r.top - parts[i].bottom))
        if (inner > 8.5) out.push(make("spacing.proximity", "gap", el, "8px between a label, its field and its tip", `${f2(inner)}px`))
        if (!next || !next.matches(FIELD) || !shown(next)) continue
        const outer = rect(next).top - rect(el).bottom
        if (outer >= 0 && outer < 2 * Math.max(8, inner) - 0.5) out.push(make("spacing.proximity", "gap", el, `at least ${f2(2 * Math.max(8, inner))}px to the next field`, `${f2(outer)}px`))
      }
      const firstLine = (n: Node): DOMRect | undefined => {
        const range = document.createRange()
        range.selectNodeContents(n)
        const walker = document.createTreeWalker(n, NodeFilter.SHOW_TEXT)
        for (let t = n.nodeType === 3 ? n : walker.nextNode(); t; t = walker.nextNode()) {
          if (!t.textContent?.trim() || t.parentElement?.closest("svg")) continue
          range.selectNodeContents(t)
          const r = range.getClientRects()[0]
          if (r && r.width > 1 && r.height > 1) return r
        }
        return undefined
      }
      const middle = (r: DOMRect) => (r.top + r.bottom) / 2
      for (const el of els.filter((e) => e.matches('[role="checkbox"], [role="radio"], input[type="checkbox"], input[type="radio"]') && shown(e) && rect(e).width <= 32)) {
        const label = (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.closest("label")
        const line = label && firstLine(label)
        if (!line || (line.left < rect(el).right && line.right > rect(el).left)) continue
        const off = middle(rect(el)) - middle(line)
        if (Math.abs(off) > 1) out.push(make("align.choice", "position", el, "centred on the first line of its words", `${f2(off)}px off`))
      }
      for (const el of els.filter((e) => e.matches('svg[data-slot*="icon"], svg.lucide') && shown(e))) {
        const row = el.parentElement
        if (!row || !/flex$/.test(cs(row).display) || !cs(row).flexDirection.startsWith("row")) continue
        const near2 = [el.previousSibling, el.nextSibling].filter((n): n is ChildNode => !!n && (n.nodeType === 3 || (n instanceof HTMLElement && shown(n))))
        for (const n of near2) {
          const line = firstLine(n)
          if (!line || (line.left < rect(el).right && line.right > rect(el).left)) continue
          const all = document.createRange()
          all.selectNodeContents(n)
          const whole = n instanceof HTMLElement ? rect(n) : all.getBoundingClientRect()
          const off = middle(rect(el)) - middle(line)
          if (Math.abs(off) > 1 && Math.abs(middle(rect(el)) - middle(whole)) > 1) out.push(make("align.icon", "position", el, "centred on the text beside it", `${f2(off)}px off`))
        }
      }

      // 4a. the grid (section 2): every padding, margin and gap is a multiple of 8px. Not spacing: a visually hidden
      // element's -1px, an auto margin, and the room a display line reserves for glyphs that hang out of its box.
      for (const el of els) {
        const s = cs(el)
        const r = rect(el)
        if (r.width <= 1 && r.height <= 1) continue
        const props = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginRight", "marginBottom", "marginLeft", ...(/flex|grid/.test(s.display) ? ["rowGap", "columnGap"] : [])] as const
        for (const p of props) {
          const v = px(s[p as "paddingTop"])
          const atom = el.getAttribute("data-feather-atom-gap")
          if (atom !== null && (p === "rowGap" || p === "columnGap")) {
            const want = atomGap[atom as keyof typeof atomGap] ?? atomGap.regular
            if (!near(v, want)) out.push(make("spacing.grid", p, el, `${want}px (${atom})`, s[p]))
            continue
          }
          if (!v || !Number.isFinite(v) || near(v / 8, Math.round(v / 8), 0.01)) continue
          if (p.startsWith("padding")) {
            const owner = cardOwner(el)
            const border = `border${p.slice(7)}Width` as "borderTopWidth"
            if (owner && near(v + px(cs(owner)[border]), 16)) continue
            // Labeled actions add a grid step on both sides of their centred line.
            if ((p === "paddingLeft" || p === "paddingRight") && el.matches(":is(button,a).h-control.px-control.label-centred") &&
                near(v + px(s[border]), (r.height - px(s.lineHeight)) / 2 + 8, 0.05)) continue
            if (el.matches('.group\\/badge, [data-slot="role-chip"]') && near(v + px(s[border]), 4)) continue
            if (el.matches(".choice-row.rounded-card") && near(v + px(s[border]), 20)) continue
          }
          if (p === "marginTop" && el.matches('[data-feather-lines="many"] > svg') &&
              near(v, (px(s.lineHeight) - r.height) / 2, 0.05)) continue
          if ((p === "marginTop" || p === "marginBottom") && el.matches("[data-feather-row] > [data-feather-label-text]") &&
              near(px(s.marginTop), -px(s.marginBottom)) && Math.abs(v) <= px(s.fontSize) / 8) continue
          // A shell can meet an 8px child at a 4px padding step.
          if (p.startsWith("padding") && el.matches(".rounded-card, .rounded-dialog, [data-feather-frame]") && near(v / 4, Math.round(v / 4), 0.01)) continue
          // A border counts inside the space it bounds: 7px and a 1px border are 8.
          if (p.startsWith("padding") && near((v + px(s[`border${p.slice(7)}Width` as "borderTopWidth"])) / 8, Math.round((v + px(s[`border${p.slice(7)}Width` as "borderTopWidth"])) / 8), 0.01)) continue
          // Inside a 24px badge or a fixed-height control, the gap is the
          // space remaining around the line box, evenly split, border included.
          if (p.startsWith("padding") && el.matches('[data-slot="badge"], .h-control.px-control.label-centred') &&
              near(v + px(s[`border${p.slice(7)}Width` as "borderTopWidth"]), (r.height - px(s.lineHeight)) / 2, 0.5)) continue
          // What label-centred takes back of the font's own offset (section 4a), on the block axis: all of it on one side,
          // or, around words that wrap, moved from one side to the other, so the two together stay on the grid.
          if (p === "paddingTop" || p === "paddingBottom") {
            const taken = lift(s)
            const both = px(s.paddingTop) + px(s.paddingBottom) + px(s.borderTopWidth) + px(s.borderBottomWidth)
            if (taken && (near(v, 2 * taken, 0.05) || (near(Math.abs(px(s.paddingTop) - px(s.paddingBottom)), 2 * taken, 0.05) && near(both / 8, Math.round(both / 8), 0.01)))) continue
          }
          if (p.startsWith("margin")) {
            const own = (el as HTMLElement).computedStyleMap?.().get(p.replace(/[A-Z]/, (ch) => `-${ch.toLowerCase()}`))
            if (String(own) === "auto" || el.matches('[data-slot="display-title"], [data-slot="statement-fill"]')) continue
          }
          out.push(make("spacing.grid", p, el, "a multiple of 8px", `${f2(v)}px`))
        }
      }

      // 4b. regions (section 3a): each data-region uses its role's inset for its density, and a shell holding regions
      // has no padding of its own.
      for (const el of els.filter((e) => e.hasAttribute("data-region"))) {
        const role = el.getAttribute("data-region") ?? ""
        const table = c.regionInsets[role]
        if (!table) {
          out.push(make("regions.inset", "data-region", el, Object.keys(c.regionInsets).join(" | "), role))
          continue
        }
        const card = cardOwner(el)
        const want = card
          ? [cs(card).borderTopWidth, cs(card).borderRightWidth, cs(card).borderBottomWidth, cs(card).borderLeftWidth].map(width => 16 - px(width))
          : table[densityOf(el, o).name] ?? table.default
        const s = cs(el)
        const got = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(px)
        if (!got.every((g, i) => near(g, want[i], 0.5))) out.push(make("regions.inset", "padding", el, `${role}: ${want.join(" ")}px (${densityOf(el, o).name})`, `${got.map(f2).join(" ")}px`))
      }
      for (const el of els) {
        const regions = [...el.children].filter((ch) => ch.hasAttribute("data-region"))
        if (regions.length < 2) continue
        const s = cs(el)
        const pad = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(px)
        if (pad.some((p) => p > 0.5)) out.push(make("regions.shell", "padding", el, "0 (a shell divided into regions; each region owns its inset)", `${pad.map(f2).join(" ")}px`))
      }

      // 5. A frame's four corners are independent. Compare the actual border
      // boxes (including the stroke), not CSS declarations or the largest
      // radius. Children can also justify an outer radius outside the standalone tiers.
      const derived = new Map<Element, Set<number>>()
      function acceptCurve(el: Element, n: number) {
        if (!derived.has(el)) derived.set(el, new Set())
        derived.get(el)!.add(n)
      }
      for (const el of els) {
        const ks = corners(el)
        const style = cs(el)
        const frame = el.matches("[data-feather-frame], .rounded-card, .rounded-dialog, .rounded-control, .rounded-inset")
        // A transparent edge band still owns the exposed corner at the
        // enclosing shell, even if this theme paints no fill on the band.
        const band = el.matches(".rounded-t-card, .rounded-t-dialog, .rounded-b-card, .rounded-b-dialog")
        const surface = frame || band || isSurface(el) || el.tagName === "IMG"
        const fixedControl = isControl(el) || el.matches("textarea, .rounded-control")
        if (fixedControl && ks.some(k => k.pct !== null || !near(k.px, 8, 0.01))) {
          out.push(make("radius.control", "border-radius", el, "8px", ks.map(fmtCorner).join(" ")))
        }
        if (ks.some(k => !isFull(k) && (k.pct !== null || (k.px > 0 && k.px < 4) || (frame && k.px === 0)))) {
          out.push(make("radius.minimum", "border-radius", el, "at least 4px", ks.map(fmtCorner).join(" ")))
        }
        if (el.matches(':is(a,button,[data-slot="button"]).label-centred:not([data-size^="icon"]), [data-feather-label], [data-slot="tabs-trigger"], [data-slot="navigation-menu-trigger"], [data-slot="navigation-menu-link"], [data-slot="accordion-trigger"]')) {
          const inline = px(style.paddingInlineStart), block = px(style.paddingBlockStart)
          const end = px(style.paddingBlockEnd)
          const balanced = near(block, end, 0.5) || (el.matches(".control-wrap") && near(Math.abs(block - end), 2 * lift(style), 0.05))
          if (inline <= Math.max(block, end) || !near(inline, px(style.paddingInlineEnd), 0.5) || !balanced)
            out.push(make("corners.gap", "button", el, "balanced sides wider than top and bottom", f2(inline) + " / " + f2(block)))
        } else if (el.matches('[data-slot="badge"], [data-feather-frame], [data-region]') ||
            (surface && ks.some(k => k.px > 0 && !isFull(k)))) {
          const padding = [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(px)
          for (const [i, value] of padding.entries()) {
            const other = padding[(i + 3) % 4]
            if (!near(value, other, 0.5)) out.push(make("corners.gap", CORNERS[i], el, "equal adjacent padding", `${f2(value)}px / ${f2(other)}px`))
          }
        }
        if (surface && !ks.every(isFull)) {
          for (let anc = el.parentElement; anc && anc !== document.body; anc = anc.parentElement) {
            const parent = corners(anc)
            const shell = anc.matches("[data-feather-frame], .rounded-card, .rounded-control, .rounded-inset, .rounded-dialog")
            if (!shell && !isSurface(anc)) continue
            if (!shell && parent.every(k => k.px === 0) && !anc.parentElement?.closest(".rounded-card,.rounded-dialog,[data-feather-frame]") &&
                !anc.style.borderRadius) break
            const outer = rect(anc)
            const inner = rect(el)
            const distances = [inner.top - outer.top, outer.right - inner.right, outer.bottom - inner.bottom, inner.left - outer.left]
            const s = cs(anc)
            const edge = [px(s.paddingTop) + px(s.borderTopWidth), px(s.paddingRight) + px(s.borderRightWidth),
              px(s.paddingBottom) + px(s.borderBottomWidth), px(s.paddingLeft) + px(s.borderLeftWidth)]
            // Only the child occupying this corner participates. A sibling in
            // the middle of a row or a floating control has no such obligation.
            for (const [i, k] of ks.entries()) {
              const j = (i + 3) % 4
              const a = distances[i], b = distances[j]
              if (isFull(parent[i]) || isFull(k) || a < -0.5 || b < -0.5) continue
              const atEdge = a <= edge[i] + 0.5 && b <= edge[j] + 0.5
              if (!atEdge && (a > Math.max(edge[i], parent[i].px) + 0.5 || b > Math.max(edge[j], parent[i].px) + 0.5)) continue
              if (!near(a, b, 0.5)) {
                out.push(make("corners.gap", CORNERS[i], el, `equal gaps to ${slotOf(anc)}`, `${f2(a)}px / ${f2(b)}px`))
                continue
              }
              // Where two regions join, the inside seam is straight. Check
              // the measured gaps above and verify the seam stays square.
              // Concentric curves belong only to the exposed outer edge.
              const inside = i < 2 ? ".rounded-b-card, .rounded-b-dialog" : ".rounded-t-card, .rounded-t-dialog"
              if (anc.matches(inside)) {
                if (parent[i].px !== 0 || parent[i].pct !== null)
                  out.push(make("radius.nesting", CORNERS[i], anc, "0px at the interior seam", fmtCorner(parent[i])))
                continue
              }
              const want = k.px + a
              if (k.pct !== null || !near(parent[i].px, want, 0.5)) {
                out.push(make("radius.nesting", CORNERS[i], anc, `${f2(want)}px (child ${f2(k.px)}px, inset ${f2(a)}px)`, fmtCorner(parent[i])))
              } else {
                acceptCurve(anc, want)
                acceptCurve(el, k.px)
              }
            }
            break
          }
        }
      }
      for (const el of els) {
        const ks = corners(el)
        const approved = [...(derived.get(el) ?? [])]
        const bad = ks.filter(k => !isFull(k) && !(k.pct === null && (inList(k.px, o.radii) || near(k.px, 0) || approved.some(v => near(v, k.px, 0.5)))))
        if (bad.length) out.push(make("radius.tier", "border-radius", el, `${o.radii.join(" | ")}px, full or concentric`, ks.map(fmtCorner).join(" ")))
      }

      // 6. icons
      const icons = els.filter(isIcon)
      for (const el of icons) {
        let w: number
        let h: number
        if (el instanceof SVGElement) {
          const s = cs(el)
          w = px(s.width)
          h = px(s.height)
          if (!Number.isFinite(w) || !Number.isFinite(h)) {
            w = rect(el).width
            h = rect(el).height
          }
        } else {
          w = rect(el).width
          h = rect(el).height
        }
        if (!inList(w, c.iconSizes) || !inList(h, c.iconSizes)) out.push(make("icons.size", "size", el, c.iconSizes.join(" | ") + "px", `${f2(w)} x ${f2(h)}px`))
      }

      // 7. whole pixels (DPR 1). Widths and x positions that text decides are exempt: a label's width is the font's.
      const precededByText = (el: Element): boolean => {
        for (let n: Node | null = el; n && n !== document.body; n = n.parentNode) {
          for (let sib = n.previousSibling; sib; sib = sib.previousSibling) {
            if (sib.nodeType === 3 && (sib.textContent ?? "").trim()) return true
            if (sib.nodeType === 1 && (sib as Element).textContent?.trim()) return true
            if (sib.nodeType === 1 && (sib as Element).querySelector("input:not([type=hidden]), select, textarea")) return true
          }
        }
        return false
      }
      const framed = new Set<Element>([...controls, ...icons])
      for (const el of els) {
        const s = cs(el)
        const bordered = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].some((w) => px(w) > 0.01)
        if (!bordered && !framed.has(el)) continue
        const r = rect(el)
        const horizontal = visibleText(el) === "" && !(el instanceof HTMLInputElement) && !(el instanceof HTMLSelectElement) && !precededByText(el)
        const props: string[] = []
        const vals: string[] = []
        const chk = (name: string, v: number) => {
          if (!near(v, Math.round(v))) {
            props.push(name)
            vals.push(`${name}=${f2(v)}`)
          }
        }
        // Layout rounds to 1/64px.
        if (!near(r.y, Math.round(r.y), 0.02)) chk("y", r.y)
        if (!near(r.height, Math.round(r.height), 0.02)) chk("height", r.height)
        if (horizontal) {
          chk("x", r.x)
          chk("width", r.width)
        }
        if (props.length) out.push({ ...make("pixels.whole", props[0], el, "whole pixels", vals.join(" ")), properties: props })
      }
      return out
    },

    motion(o) {
      const out: Failure[] = []
      const curve = o.curve.replace(/\s+/g, "")
      const targets: [Element, string | undefined][] = []
      for (const el of [document.documentElement, ...all()]) {
        targets.push([el, undefined])
        for (const p of ["::before", "::after"]) {
          const content = cs(el, p).content
          if (content && content !== "none" && content !== "normal") targets.push([el, p])
        }
      }
      for (const [el, p] of targets) {
        if (p === undefined && el !== document.documentElement && !rendered(el)) continue
        const s = cs(el, p)
        const props = splitTop(s.transitionProperty)
        const durs = times(s.transitionDuration)
        const fns = splitTop(s.transitionTimingFunction)
        for (let i = 0; i < props.length; i++) {
          const d = durs[i % durs.length]
          if (!(d > 0.0001)) continue
          const suffix = p ?? ""
          if (props[i] === "all") out.push(make("motion.all", "transition-property", el, "named properties, never all", `all ${f2(d)}ms`, suffix))
          const fn = fns[i % fns.length]
          if (fn.replace(/\s+/g, "") !== curve) out.push(make("motion.curve", "transition-timing-function", el, o.curve, `${fn} (${props[i]})`, suffix))
          if (!inList(d, o.durations, 0.5)) out.push(make("motion.duration", "transition-duration", el, o.durations.join(" | ") + "ms", `${f2(d)}ms (${props[i]})`, suffix))
        }
      }
      return out
    },

    reduced() {
      const out: Failure[] = []
      for (const el of [document.documentElement, ...all()]) {
        for (const p of [undefined, "::before", "::after"]) {
          if (p) {
            const content = cs(el, p).content
            if (!content || content === "none" || content === "normal") continue
          } else if (el !== document.documentElement && !rendered(el)) continue
          const s = cs(el, p)
          const t = times(s.transitionDuration).filter((d) => d > 0.0100001)
          const a = times(s.animationDuration).filter((d) => d > 0.0100001)
          const suffix = p ?? ""
          if (t.length) out.push(make("motion.reduced", "transition-duration", el, "<= 0.01ms", s.transitionDuration, suffix))
          if (a.length) out.push(make("motion.reduced", "animation-duration", el, "<= 0.01ms", s.animationDuration, suffix))
        }
      }
      return out
    },

    interactive() {
      return visible()
        .filter((el) => el.matches(c.interactive))
        .map((el) => ({ id: idOf(el), slot: slotOf(el), selector: selector(el) }))
    },

    prepare(id) {
      const el = byId.get(id)
      if (!el || !el.isConnected) return null
      el.scrollIntoView({ block: "center", inline: "center" })
      const r = rect(el)
      if (r.width <= 0 || r.height <= 0) return null
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    },

    baseline() {
      arrive()
      base = snapshot()
      worn = new Map([...document.querySelectorAll("body *")].map((el) => [el, edge(el)]))
    },

    compare(rule, triggerId) {
      const trigger = triggerId === null ? document.activeElement : byId.get(triggerId)
      if (!trigger) return []
      const now = snapshot()
      const moved: string[] = []
      for (const [el, b] of base) {
        const n = now.get(el)
        if (!n || !el.isConnected) continue
        const d = [n[0] - b[0], n[1] - b[1], n[2] - b[2], n[3] - b[3]]
        if (d.some((v) => Math.abs(v) > 0.5)) moved.push(`${slotOf(el)} ${selector(el)} (dx ${f2(d[0])}, dy ${f2(d[1])}, dw ${f2(d[2])}, dh ${f2(d[3])})`)
      }
      if (!moved.length) return []
      return [make(rule, "layout", trigger, "no box moves or resizes by more than 0.5px", `${moved.length} moved: ${moved.slice(0, 3).join("; ")}`)]
    },

    focusCheck() {
      arrive()
      const el = document.activeElement
      if (!el || el === document.body || el === document.documentElement || visited.has(el)) return { end: true, failures: [] }
      visited.add(el)
      idOf(el)
      const failures: Failure[] = []
      // A field drawn as a container wears the ring itself (field-shell); then its input shows nothing, and never both.
      // Lit means anything drawn on the edge that was not there at rest: an outline, a shadow or a changed border.
      const lit = (n: Element) => worn.has(n) && worn.get(n) !== edge(n)
      const own = ringOk(el)
      const shells: Element[] = []
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (lit(p)) shells.push(p)
      const typed = el.matches('textarea, input, [contenteditable="true"]')
      const ring = own.ok || !typed ? own : (shells.map(ringOk).find((s) => s.ok) ?? own)
      const rings = shells.length + (own.ok || lit(el) ? 1 : 0)
      if (rings > 1) failures.push(make("focus.single", "outline", el, "one ring, on the outer edge of what is focused", `${rings} rings`))
      if (!ring.ok) failures.push(make("focus.ring", "outline", el, `outline ${c.focus.width}px offset ${c.focus.offset}px (or an equivalent ${c.focus.width}px ring)`, ring.actual))
      return { end: false, failures }
    },

    focusById(id) {
      const el = byId.get(id)
      if (!el || !el.isConnected || visited.has(el)) return false
      ;(el as HTMLElement).focus({ preventScroll: true })
      return document.activeElement === el
    },

    blur() {
      ;(document.activeElement as HTMLElement | null)?.blur?.()
      visited.clear()
    },
  }
  window.__audit = api
}
