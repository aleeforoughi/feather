/** One coordinator for React, portals and static markup, even across bundles. */
const adaptiveRegistry = Symbol.for("feather.layout")
type LayoutRoot = Document & {
  [adaptiveRegistry]?: { count: number; stop: () => void }
}

export function observeLayout(doc: LayoutRoot) {
  if (!doc[adaptiveRegistry])
    doc[adaptiveRegistry] = { count: 0, stop: watchLayout(doc) }
  const group = doc[adaptiveRegistry]
  group.count++
  let released = false
  return () => {
    if (released) return
    released = true
    if (--group.count === 0) {
      group.stop()
      delete doc[adaptiveRegistry]
    }
  }
}

function watchLayout(doc: Document) {
  const win = doc.defaultView
  if (!win?.ResizeObserver || !win.MutationObserver) return () => {}
  const root = doc.documentElement
  const media = win.matchMedia("(prefers-reduced-motion: reduce)")
  const selector = "[data-feather-flow], [data-feather-reflow]"
  const groups = new Map<Element, Set<HTMLElement>>()
  const previous = new WeakMap<
    HTMLElement,
    { x: number; y: number; width: number }
  >()
  const animations = new Map<HTMLElement, Animation>()
  const cancel = (item: HTMLElement) => {
    animations.get(item)?.cancel()
    animations.delete(item)
  }
  const stopMoves = () => {
    for (const item of animations.keys()) cancel(item)
  }

  // The browser snaps fine borders to device pixels. Measure the painted
  // width at this zoom instead of guessing a rounding mode or DPR.
  const rule = "--feather-painted-stroke"
  const original = root.style.getPropertyValue(rule)
  const sample = doc.createElement("span")
  sample.setAttribute("aria-hidden", "true")
  sample.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;inset:0 auto auto 0;inline-size:var(--feather-grid);block-size:0;border-inline-start:solid var(--feather-stroke-secondary);box-sizing:content-box"
  const measure = () => {
    const width = parseFloat(
      win.getComputedStyle(sample).borderInlineStartWidth
    )
    const unit = parseFloat(win.getComputedStyle(root).fontSize)
    if (unit && width)
      root.style.setProperty(rule, String(width / unit) + "rem")
  }
  const calibration = new win.ResizeObserver(measure)
  const mount = () => {
    doc.body.appendChild(sample)
    calibration.observe(sample, { box: "border-box" })
    measure()
  }
  if (doc.body) mount()
  else doc.addEventListener("DOMContentLoaded", mount, { once: true })

  // CSS owns the final geometry, including during a drag. Animate only the
  // translation at a wrap. Scaling text or interpolating the width in JS
  // would blur glyphs and cause a second round of layout each frame.
  const layout = new win.ResizeObserver((entries) => {
    const changed = new Set<Element>()
    for (const { target } of entries) {
      if (groups.has(target)) changed.add(target)
      if (target.parentElement && groups.has(target.parentElement))
        changed.add(target.parentElement)
    }
    const updates: (() => void)[] = []
    for (const group of changed) {
      const time = win
        .getComputedStyle(group)
        .getPropertyValue("--feather-reflow-time")
        .trim()
      const duration = parseFloat(time) * (time.endsWith("ms") ? 1 : 1000)
      const items = groups.get(group)!
      for (const item of items) {
        const old = previous.get(item)
        const x = item.offsetLeft,
          y = item.offsetTop,
          width = item.offsetWidth
        previous.set(item, { x, y, width })
        if (
          !old?.width ||
          !width ||
          media.matches ||
          !duration ||
          !item.animate ||
          item.contains(doc.activeElement) ||
          !item.offsetParent
        ) {
          if (animations.has(item)) updates.push(() => cancel(item))
          continue
        }
        const dx = old.x - x,
          dy = old.y - y
        // Continuous grid-track growth follows the pointer without delay.
        if (!dy && Math.abs(dx) < Math.min(old.width, width) / 2) continue
        const transform = win.getComputedStyle(item).translate
        if (transform !== "none" && !animations.has(item)) continue
        const [a, b] = transform.split(" ").map(parseFloat)
        const unit = parseFloat(win.getComputedStyle(root).fontSize)
        if (!unit) continue
        const from =
          [(dx + (a || 0)) / unit, (dy + (b || 0)) / unit].join("rem ") + "rem"
        updates.push(() => {
          cancel(item)
          const move = item.animate(
            [{ translate: from }, { translate: "none" }],
            {
              duration,
              easing: "cubic-bezier(.22,.7,.25,1)",
            }
          )
          animations.set(item, move)
          move.onfinish = () => {
            if (animations.get(item) === move) animations.delete(item)
          }
        })
      }
    }
    for (const apply of updates) apply()
  })
  const clear = (group: Element) => {
    layout.unobserve(group)
    for (const item of groups.get(group) ?? []) {
      if (!groups.has(item)) layout.unobserve(item)
      previous.delete(item)
      cancel(item)
    }
    groups.delete(group)
  }
  function refresh(group: Element) {
    if (!group.matches(selector) || !group.isConnected) return clear(group)
    const items = new Set(
      Array.from(group.children).filter(
        (el): el is HTMLElement => el instanceof win!.HTMLElement
      )
    )
    for (const old of groups.get(group) ?? [])
      if (!items.has(old)) {
        if (!groups.has(old)) layout.unobserve(old)
        cancel(old)
        previous.delete(old)
      }
    groups.set(group, items)
    layout.observe(group)
    for (const item of items) layout.observe(item)
  }
  const changes = new win.MutationObserver((records) => {
    const dirty = new Set<Element>()
    let removed = false
    for (const record of records) {
      const target = record.target as Element
      if (groups.has(target) || target.matches(selector)) dirty.add(target)
      for (const node of record.addedNodes)
        if (node.nodeType === 1) {
          const added = node as Element
          if (added.matches(selector)) dirty.add(added)
          for (const nested of added.querySelectorAll(selector))
            dirty.add(nested)
        }
      removed ||= record.removedNodes.length > 0
    }
    if (removed)
      for (const group of groups.keys()) if (!group.isConnected) clear(group)
    for (const group of dirty) refresh(group)
  })
  for (const group of doc.querySelectorAll(selector)) refresh(group)
  changes.observe(root, {
    subtree: true,
    childList: true,
    attributeFilter: ["data-feather-flow", "data-feather-reflow"],
  })
  // A target must already be under the pointer or focus ring on activation.
  media.addEventListener("change", stopMoves)
  doc.addEventListener("focusin", stopMoves)
  win.addEventListener("resize", measure)
  return () => {
    changes.disconnect()
    layout.disconnect()
    calibration.disconnect()
    doc.removeEventListener("DOMContentLoaded", mount)
    doc.removeEventListener("focusin", stopMoves)
    media.removeEventListener("change", stopMoves)
    win.removeEventListener("resize", measure)
    stopMoves()
    sample.remove()
    if (original) root.style.setProperty(rule, original)
    else root.style.removeProperty(rule)
  }
}
