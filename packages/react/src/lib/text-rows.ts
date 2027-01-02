/** A direct label separates the words from any trailing controls or notes.
 * A plain row or wrapping Button can instead contain text and inline emphasis. */
const textRowSelector = '[data-feather-row], [data-slot="button"].control-wrap'
const textLabelSelector = ":scope > [data-feather-label-text]"
const textLinesAttribute = "data-feather-lines"
const textRowRegistry = Symbol.for("feather.textRows")
type TextRoot = Document & {
  [textRowRegistry]?: { users: number; stop: () => void }
}

/** Count actual lines, not fragments. Bidi runs and nested emphasis can produce
 * several rectangles on a single baseline. Ignore empty or unpainted labels. */
function measureLines(row: Element, label: Element, range: Range) {
  if ((row as HTMLElement).isContentEditable) return null
  const vertical =
    row.ownerDocument.defaultView!.getComputedStyle(label).writingMode !==
    "horizontal-tb"
  let first: DOMRect | undefined
  const visit = (node: Node): boolean => {
    if (node.nodeType === 3) {
      if (!node.nodeValue?.trim()) return false
      range.selectNodeContents(node)
      for (const rect of range.getClientRects()) {
        if (!rect.width || !rect.height) continue
        if (!first) first = rect
        // Compare the block-axis bands, allowing for different font ascents.
        const overlap = vertical
          ? Math.min(first.right, rect.right) - Math.max(first.left, rect.left)
          : Math.min(first.bottom, rect.bottom) - Math.max(first.top, rect.top)
        const size = vertical
          ? Math.min(first.width, rect.width)
          : Math.min(first.height, rect.height)
        if (overlap < size / 2) return true
      }
    } else if (node.nodeType === 1) {
      const el = node as HTMLElement
      if (
        el.isContentEditable ||
        el.matches(
          'svg, input, textarea, select, script, style, [hidden], [aria-hidden="true"], [role="img"], [data-slot="icon"]'
        )
      )
        return false
      if (el !== row && el.matches(textRowSelector)) return false
      for (const child of el.childNodes) if (visit(child)) return true
    }
    return false
  }
  return visit(label) ? "many" : first ? "one" : null
}

/** Shared by all roots in a document, including portals. No DOM wrappers,
 * text replacement, font overrides or changes to native editing surfaces. */
export function observeTextRows(doc: TextRoot) {
  let shared = doc[textRowRegistry]
  if (!shared) {
    shared = { users: 0, stop: trackTextRows(doc) }
    doc[textRowRegistry] = shared
  }
  shared.users++
  let released = false
  return () => {
    if (released) return
    released = true
    if (--shared.users === 0) {
      shared.stop()
      delete doc[textRowRegistry]
    }
  }
}

function trackTextRows(doc: Document) {
  const win = doc.defaultView
  if (!win?.ResizeObserver || !win.MutationObserver) return () => {}
  const range = doc.createRange()
  const rows = new Map<
    Element,
    {
      original: string | null
      label: Element | null
      content: MutationObserver
    }
  >()
  const dirty = new Set<Element>()
  let frame = 0
  let stopped = false
  const write = (row: Element, value: string | null) => {
    if (row.getAttribute(textLinesAttribute) === value) return
    if (value === null) row.removeAttribute(textLinesAttribute)
    else row.setAttribute(textLinesAttribute, value)
  }
  const flush = () => {
    frame = 0
    // Read every dirty row before any write. Neither the attribute nor its
    // alignment styles are part of the mutation filter below.
    const results: [Element, string | null][] = []
    for (const row of dirty) {
      const state = rows.get(row)
      if (!state) continue
      const label = row.querySelector(textLabelSelector)
      if (label !== state.label) {
        if (state.label) sizes.unobserve(state.label)
        if (label) sizes.observe(label)
        state.label = label
      }
      results.push([
        row,
        measureLines(row, label ?? row, range) ?? state.original,
      ])
    }
    dirty.clear()
    range.selectNodeContents(doc.documentElement)
    for (const [row, value] of results) write(row, value)
  }
  const queue = (row: Element | null) => {
    if (!row || !rows.has(row)) return
    dirty.add(row)
    if (!frame) frame = win.requestAnimationFrame(flush)
  }
  const reflow = () => {
    if (!stopped) for (const row of rows.keys()) queue(row)
  }
  const sizes = new win.ResizeObserver((entries) => {
    for (const { target } of entries)
      queue(rows.has(target) ? target : target.parentElement)
  })
  const register = (row: Element) => {
    if (!rows.has(row)) {
      // Watch only opted-in subtrees for text or style changes. This catches
      // font-size changes inside a fixed-height row even if its box never grows.
      const content = new win.MutationObserver(() => queue(row))
      content.observe(row, {
        subtree: true,
        characterData: true,
        childList: true,
        attributeFilter: [
          "data-feather-label-text",
          "data-slot",
          "class",
          "style",
          "contenteditable",
          "hidden",
          "aria-hidden",
          "dir",
          "lang",
        ],
      })
      rows.set(row, {
        original: row.getAttribute(textLinesAttribute),
        label: null,
        content,
      })
      sizes.observe(row)
    }
    queue(row)
  }
  const discover = (root: Element) => {
    if (root.matches(textRowSelector)) register(root)
    for (const row of root.querySelectorAll(textRowSelector)) register(row)
  }
  const release = (row: Element) => {
    const state = rows.get(row)
    if (!state) return
    state.content.disconnect()
    sizes.unobserve(row)
    if (state.label) sizes.unobserve(state.label)
    dirty.delete(row)
    rows.delete(row)
    write(row, state.original)
  }
  // Discover new rows incrementally. Never subscribe the whole document to
  // text edits, inline style animation, or our own data-feather-lines writes.
  const changes = new win.MutationObserver((records) => {
    let removed = false
    for (const change of records) {
      if (change.type === "childList") {
        for (const node of change.addedNodes)
          if (node.nodeType === 1 && node.isConnected) discover(node as Element)
        removed ||= Array.from(change.removedNodes).some(
          (node) => node.nodeType === 1
        )
      } else {
        const target = change.target as Element
        if (target.isConnected && target.matches(textRowSelector))
          register(target)
        else if (rows.has(target)) release(target)
      }
    }
    if (removed)
      for (const row of rows.keys())
        if (!row.isConnected || row.ownerDocument !== doc) release(row)
  })
  changes.observe(doc.documentElement, {
    subtree: true,
    childList: true,
    attributeFilter: ["data-feather-row", "data-slot", "class"],
  })
  // FillLight updates --fill-x/y on the root on every pointer frame.
  // Only a change in the root's text settings warrants a full remeasure.
  const rootType = (el: HTMLElement) => {
    const style = el.style
    return [
      style.font,
      style.fontSize,
      style.fontFamily,
      style.fontWeight,
      style.letterSpacing,
      style.lineHeight,
      style.wordSpacing,
      style.getPropertyValue("--feather-text-scale"),
      style.getPropertyValue("--feather-root-scale"),
    ].join("|")
  }
  const settings = new Map(
    [doc.documentElement, doc.body]
      .filter(Boolean)
      .map((el) => [el, rootType(el)])
  )
  const typography = new win.MutationObserver((records) => {
    for (const record of records) {
      const el = record.target as HTMLElement
      const value = rootType(el)
      if (record.attributeName === "style" && value === settings.get(el))
        continue
      settings.set(el, value)
      reflow()
      break
    }
  })
  const context = {
    attributeFilter: ["class", "style", "dir", "lang", "contenteditable"],
  }
  typography.observe(doc.documentElement, context)
  if (doc.body) typography.observe(doc.body, context)
  discover(doc.documentElement)
  win.addEventListener("resize", reflow)
  doc.fonts?.addEventListener("loadingdone", reflow)
  doc.fonts?.addEventListener("loadingerror", reflow)
  return () => {
    stopped = true
    changes.disconnect()
    typography.disconnect()
    sizes.disconnect()
    win.removeEventListener("resize", reflow)
    doc.fonts?.removeEventListener("loadingdone", reflow)
    doc.fonts?.removeEventListener("loadingerror", reflow)
    if (frame) win.cancelAnimationFrame(frame)
    for (const row of rows.keys()) release(row)
  }
}
