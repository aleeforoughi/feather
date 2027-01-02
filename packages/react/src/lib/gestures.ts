/**
 * Progressive enhancement for rows with an existing, visible options
 * button. Never synthesize a tap, intercept scrolling or touch a form field.
 * A short hold reveals the same detail as hover. Release after a longer
 * hold opens options. Moving off, scrolling or another finger cancels it.
 */
const gesturesRegistry = Symbol.for("feather.gestures")
type GestureRoot = Document & {
  [gesturesRegistry]?: { count: number; stop: () => void }
}

export function observeGestures(doc: GestureRoot) {
  if (!doc[gesturesRegistry])
    doc[gesturesRegistry] = { count: 0, stop: installGestures(doc) }
  const shared = doc[gesturesRegistry]
  shared.count++
  let released = false
  return () => {
    if (released) return
    released = true
    if (--shared.count === 0) {
      shared.stop()
      delete doc[gesturesRegistry]
    }
  }
}

function installGestures(doc: Document) {
  const win = doc.defaultView
  if (!win?.PointerEvent) return () => {}
  const scope = new win.AbortController()
  const options = { capture: true, passive: true, signal: scope.signal }
  const row = "[data-feather-hold]"
  const menu =
    'button[data-feather-options]:is([aria-haspopup="menu"],[aria-haspopup="true"]):not(:disabled,[aria-disabled=true])'
  const optionsButton = (target: Element) => {
    const button = target.querySelector<HTMLButtonElement>(menu)
    if (!button || button.closest(row) !== target || button.closest("[hidden],[inert]")) return null
    return button.getClientRects().length && win.getComputedStyle(button).visibility === "visible" ? button : null
  }
  let active: {
    id: number
    x: number
    y: number
    target: HTMLElement
    tolerance: number
  } | null = null
  let peek = 0,
    ready = 0,
    expiry = 0
  let suppress: HTMLElement | null = null
  const clear = () => {
    win.clearTimeout(peek)
    win.clearTimeout(ready)
    active?.target.removeAttribute("data-feather-held")
    active = null
  }
  const open = (button: HTMLButtonElement) => {
    button.focus({ preventScroll: true })
    if (button.getAttribute("aria-expanded") !== "true") button.click()
  }
  doc.addEventListener(
    "pointerdown",
    (e) => {
      clear()
      suppress = null
      if (
        !e.isPrimary ||
        e.pointerType !== "touch" ||
        !(e.target instanceof win.Element)
      )
        return
      const target = e.target.closest<HTMLElement>(row)
      if (
        !target ||
        !optionsButton(target) ||
        e.target.closest(
          "button, input, textarea, select, [contenteditable], [role=slider], [draggable=true]"
        )
      )
        return
      const unit = parseFloat(
        win.getComputedStyle(doc.documentElement).fontSize
      )
      active = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        target,
        tolerance: unit * 0.625,
      }
      peek = win.setTimeout(
        () => target.setAttribute("data-feather-held", "peek"),
        160
      )
      ready = win.setTimeout(() => {
        if (!target.isConnected || !optionsButton(target)) return
        target.setAttribute("data-feather-held", "ready")
        if (
          target.hasAttribute("data-feather-haptic") &&
          !target.closest('[data-motion="reduced"]') &&
          !win.matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          win.navigator.vibrate?.(10)
      }, 420)
    },
    options
  )
  doc.addEventListener(
    "pointermove",
    (e) => {
      if (
        active &&
        (active.id !== e.pointerId ||
          Math.hypot(e.clientX - active.x, e.clientY - active.y) >
            active.tolerance)
      )
        clear()
    },
    options
  )
  doc.addEventListener(
    "pointerup",
    (e) => {
      if (!active || e.pointerId !== active.id) return clear()
      const { target } = active
      const button = optionsButton(target)
      const show =
        button &&
        target.dataset.featherHeld === "ready" &&
        target.isConnected &&
        !doc.getSelection()?.toString() &&
        Math.hypot(e.clientX - active.x, e.clientY - active.y) <=
          active.tolerance
      clear()
      if (!button || !show) return
      suppress = target
      win.clearTimeout(expiry)
      expiry = win.setTimeout(() => {
        suppress = null
      }, 600)
      open(button)
    },
    options
  )
  // Preserve the system menu for ordinary links outside the opted-in
  // surface, right clicks, and text selections.
  doc.addEventListener(
    "contextmenu",
    (e) => {
      if (
        active && optionsButton(active.target) &&
        e.target instanceof win.Node &&
        active.target.contains(e.target) &&
        !doc.getSelection()?.toString()
      )
        e.preventDefault()
    },
    { ...options, passive: false }
  )
  doc.addEventListener(
    "click",
    (e) => {
      if (
        suppress &&
        e.isTrusted &&
        e.detail &&
        e.target instanceof win.Node &&
        suppress.contains(e.target)
      ) {
        suppress = null
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    { ...options, passive: false }
  )
  doc.addEventListener(
    "keydown",
    (e) => {
      clear()
      if (
        e.defaultPrevented ||
        e.repeat ||
        !(e.target instanceof win.Element) ||
        !(e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))
      )
        return
      if (e.target.closest("input, textarea, select, [contenteditable]")) return
      const target = e.target.closest(row)
      const button = target && optionsButton(target)
      if (button) {
        e.preventDefault()
        open(button)
      }
    },
    { ...options, passive: false }
  )
  for (const event of [
    "pointercancel",
    "scroll",
    "visibilitychange",
    "dragstart",
  ])
    doc.addEventListener(event, clear, options)
  win.addEventListener("blur", clear, options)
  return () => {
    clear()
    win.clearTimeout(expiry)
    scope.abort()
  }
}
