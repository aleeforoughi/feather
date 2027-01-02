/** One emphasis owner per document, independent of how many roots or portals it has.
 * Ranking never dispatches an event, changes focus or changes a control's enabled state.
 */
const primary = '[data-feather-primary], [data-slot="button"][data-variant="default"], .btn.primary, .btn-primary, button.primary, a.primary, button.bg-primary, a.bg-primary, [role="button"].bg-primary, [data-slot="badge"][data-variant="default"], [data-slot="badge"][data-variant="attention"]'
const region = '[data-feather-scope], [data-next-step], [data-slot="card"], [data-feather-card], .whoush-widget, form, [role="dialog"], dialog, section, aside, header, footer, nav, main, [role="log"]'
const waiting = '[data-feather-priority="required"], [data-focus="1"], [data-needs-answer="true"], [role="alertdialog"]'
const registry = new WeakMap<Document, { count: number; stop: () => void }>()
export function followPrimary(doc: Document) {
  let row = registry.get(doc)
  if (!row) {
    row = { count: 0, stop: track(doc) }
    registry.set(doc, row)
  }
  row.count++
  return () => {
    if (--row.count === 0) {
      row.stop()
      registry.delete(doc)
    }
  }
}
function track(doc: Document) {
  const win = doc.defaultView!
  let point: Element | null = null
  let mode: "touch" | "keyboard" | "mouse" = "touch"
  let frame = 0
  let refresh = true
  let controls: Element[] = []
  const owned = new Set<Element>()
  const update = () => {
    frame = 0
    if (refresh) {
      controls = [...doc.querySelectorAll(primary)]
      for (const node of owned) if (!node.isConnected || !node.matches(primary)) {
        node.removeAttribute("data-feather-emphasis")
        owned.delete(node)
      }
      refresh = false
    }
    const modal = [...doc.querySelectorAll('dialog[open], [aria-modal="true"]')].reverse().find(el => el.getClientRects().length)
    const target = mode === "keyboard" ? doc.activeElement : mode === "mouse" && point?.isConnected ? point : null
    const hovered = target?.closest(primary)
    const scope = target?.closest(region)
    let next: Element | null = null
    let best = -1
    for (const item of controls) {
      if ((modal && !modal.contains(item)) || item.closest('[hidden], [inert], [aria-hidden="true"], [aria-disabled="true"], :disabled') ||
        item.matches('[aria-busy="true"]')) continue
      const box = item.getBoundingClientRect()
      if (!box.width || !box.height || box.bottom <= 0 || box.top >= win.innerHeight ||
          box.left >= win.innerWidth || box.right <= 0 || win.getComputedStyle(item).visibility !== "visible") continue
      const area = item.closest(region)
      const local = scope && (scope === area || scope.contains(item))
      const rank = (item === hovered ? 256 : local ? 128 : 0)
        + (item.matches(waiting) || item.closest(waiting) ? 64 : 0)
        + (item.matches('button, a, input, [role="button"]') ? 32 : 0)
        + (item.closest("header, nav, aside, footer") ? 0 : 16)
        + (item.closest('main, form, [role="log"]') ? 8 : 0)

      if (rank > best) { best = rank; next = item }
    }
    // Mutations are batched before paint. Remove emphasis before granting it.
    for (const item of controls) {
      if (item !== next && item.getAttribute("data-feather-emphasis") !== "neutral") item.setAttribute("data-feather-emphasis", "neutral")
      owned.add(item)
    }
    if (next && next.getAttribute("data-feather-emphasis") !== "primary") next.setAttribute("data-feather-emphasis", "primary")
  }
  const schedule = () => { if (!frame) frame = win.requestAnimationFrame(update) }
  const changes = new MutationObserver(() => { refresh = true; schedule() })
  changes.observe(doc.documentElement, { subtree: true, childList: true, attributes: true,
    attributeFilter: ["disabled","hidden","class","open","inert","aria-hidden","aria-disabled","aria-busy","aria-modal","data-focus","data-needs-answer","data-feather-priority","data-feather-primary","data-variant"] })
  const options = { capture: true, passive: true }
  const pointer = (event: PointerEvent) => {
    mode = event.pointerType === "touch" ? "touch" : "mouse"
    point = mode === "mouse" && event.target instanceof Element ? event.target : null
    schedule()
  }
  const leave = (event: PointerEvent) => { if (!event.relatedTarget) { point = null; schedule() } }
  const keyboard = () => { mode = "keyboard"; schedule() }
  const focus = () => { if (doc.activeElement?.matches(":focus-visible")) mode = "keyboard"; schedule() }
  doc.addEventListener("pointerover", pointer, options)
  doc.addEventListener("pointerdown", pointer, options)
  doc.addEventListener("pointerout", leave, options)
  doc.addEventListener("keydown", keyboard, options)
  doc.addEventListener("focusin", focus, options)
  doc.addEventListener("focusout", schedule, options)
  doc.addEventListener("scroll", schedule, options)
  win.addEventListener("resize", schedule, options)
  win.addEventListener("pageshow", schedule, options)
  update()
  return () => {
    // Embedding pages can wrap event registration. Explicit removal lets the
    // host release its records as well as the browser's native listeners.
    doc.removeEventListener("pointerover", pointer, options)
    doc.removeEventListener("pointerdown", pointer, options)
    doc.removeEventListener("pointerout", leave, options)
    doc.removeEventListener("keydown", keyboard, options)
    doc.removeEventListener("focusin", focus, options)
    doc.removeEventListener("focusout", schedule, options)
    doc.removeEventListener("scroll", schedule, options)
    win.removeEventListener("resize", schedule, options)
    win.removeEventListener("pageshow", schedule, options)
    changes.disconnect()
    if (frame) win.cancelAnimationFrame(frame)
    for (const item of owned) item.removeAttribute("data-feather-emphasis")
  }
}
