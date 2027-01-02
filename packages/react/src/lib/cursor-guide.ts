/** A single visual guide per document. Keeps the real hit point, focus,
 * reading order and native controls intact. Never samples images or video. */
const cursorRegistry = Symbol.for("feather.cursor-guide")
type CursorRoot = Document & {
  [cursorRegistry]?: { count: number; stop: () => void }
}

export function observeCursor(doc: CursorRoot) {
  if (!doc[cursorRegistry])
    doc[cursorRegistry] = { count: 0, stop: installCursor(doc) }
  const shared = doc[cursorRegistry]
  shared.count++
  let released = false
  return () => {
    if (released) return
    released = true
    if (--shared.count === 0) {
      shared.stop()
      delete doc[cursorRegistry]
    }
  }
}

function installCursor(doc: Document) {
  const win = doc.defaultView
  if (!win?.matchMedia || !win.PointerEvent) return () => {}
  const scope = new win.AbortController()
  const opts = { passive: true, capture: true, signal: scope.signal }
  const root = doc.documentElement
  const preferNative = win.matchMedia(
    "(forced-colors: active), (prefers-reduced-motion: reduce), (prefers-contrast: more)"
  )
  const fine = win.matchMedia("(any-hover: hover) and (any-pointer: fine)")
  const touch = win.matchMedia("(pointer: coarse)")
  const ring = doc.createElement("span")
  const hint = doc.createElement("span")
  ring.setAttribute("data-feather-ring", "")
  hint.setAttribute("data-feather-hint", "")
  for (const node of [ring, hint]) {
    node.setAttribute("aria-hidden", "true")
    node.hidden = true
  }
  const editing =
    "input,textarea,select,option,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox],[role=searchbox]"
  const popup =
    "dialog[open],[popover],[role=dialog],[role=alertdialog],[role=menu],[role=listbox]"
  const native =
    editing + "," + popup +
    ",[draggable=true],video,audio,iframe,canvas,object,embed,[data-feather-cursor=native],[role=slider],pre,code"
  const action =
    "button,a[href],summary,[role=button],[role=link],[role=menuitem],[role=tab]"
  let owner: Element | null = null,
    over: Element | null = null
  let x = 0,
    y = 0,
    frame = 0,
    timeout = 0
  let usingMouse = false,
    mounted = false
  const seen = new WeakSet<Element>()
  let anchor: Element | null = null
  const clearHint = () => {
    hint.hidden = true
    win.clearTimeout(timeout)
    anchor = null
  }
  const reset = () => {
    if (frame) win.cancelAnimationFrame(frame)
    frame = 0
    owner?.removeAttribute("data-feather-point")
    owner = null
    over = null
    ring.hidden = true
    ring.removeAttribute("data-pressed")
    clearHint()
  }
  const allowed = () =>
    !doc.hidden &&
    root.dataset.featherCursor !== "native" &&
    root.dataset.motion !== "reduced" &&
    doc.body?.dataset.motion !== "reduced"
  const place = (el: Element, mobile: boolean) => {
    const host = el as HTMLElement
    const text = mobile
      ? host.dataset.featherGuideTouch
      : host.dataset.featherGuide
    if (!text || seen.has(el) || !allowed()) return clearHint()
    if (anchor !== el) {
      clearHint()
      anchor = el
      hint.textContent = text
      hint.hidden = false
      timeout = win.setTimeout(() => {
        seen.add(el)
        clearHint()
      }, 4500)
    }
    const view = win.visualViewport
    const left = view?.offsetLeft ?? 0,
      top = view?.offsetTop ?? 0
    const right = left + (view?.width ?? win.innerWidth),
      bottom = top + (view?.height ?? win.innerHeight)
    const gap = parseFloat(win.getComputedStyle(hint).marginTop)
    const w = hint.offsetWidth,
      h = hint.offsetHeight
    const setAt = (a: number, b: number) => {
      hint.style.left = String(a - gap) + "px"
      hint.style.top = String(b - gap) + "px"
    }
    if (w + 2 * gap > right - left || h + 2 * gap > bottom - top)
      return clearHint()
    if (!mobile) {
      const a = x + w + 2 * gap > right ? x - gap - w : x + gap
      const b = y + h + 2 * gap > bottom ? y - gap - h : y + gap
      return setAt(Math.max(left + gap, a), Math.max(top + gap, b))
    }
    // Prefer unoccupied space near the bottom. Fall back to the top.
    // Don't cover text, sticky actions, focused controls or the keyboard.
    const a = (left + right - w) / 2
    const box = host.getBoundingClientRect()
    if (a < box.left || a + w > box.right) return clearHint()
    const obstacles = Array.from(
      doc.querySelectorAll(
        [action, editing, popup, "header,footer,nav,h1,h2,h3,p,[role=banner],[data-composer],[data-feather-reserve]"].join(",")
      )
    ).filter(item => {
      if (item.closest("[hidden],[inert]")) return false
      if (item.checkVisibility)
        return item.checkVisibility({ visibilityProperty: true, opacityProperty: true })
      const style = win.getComputedStyle(item)
      return style.visibility === "visible" && style.opacity !== "0"
    }).map(item => item.getBoundingClientRect())
    for (const b of [
      bottom - gap - h,
      bottom - 4 * gap - h,
      bottom - 7 * gap - h,
      top + gap,
      top + 4 * gap,
      top + 6 * gap,
      top + 7 * gap,
    ]) {
      if (b < top + gap || b + h > bottom - gap) continue
      if (b < box.top || b + h > box.bottom) continue
      const occupied = obstacles.some((r) => {
        return (
          r.width &&
          r.height &&
          r.left < a + w &&
          r.right > a &&
          r.top < b + h + gap / 2 &&
          r.bottom > b - gap / 2
        )
      })
      if (!occupied) {
        setAt(a, b)
        return
      }
    }
    clearHint()
  }
  function mobileHint() {
    if (
      !mounted ||
      usingMouse ||
      !touch.matches ||
      !allowed() ||
      doc.activeElement?.closest(editing + "," + popup)
    )
      return clearHint()
    const host = doc.querySelector<HTMLElement>("[data-feather-guide-touch]")
    if (host && !win!.scrollY && !seen.has(host)) place(host, true)
  }
  function mount() {
    doc.body.append(ring, hint)
    mounted = true
    mobileHint()
  }
  if (doc.body) mount()
  else doc.addEventListener("DOMContentLoaded", mount, { ...opts, once: true })

  // Use a control's contrasting ink over gradients, including transparent
  // backgrounds and inset washes. SVG descendants share the action's tone.
  const isDark = (value: string) => {
    const rgb = value.match(/^rgba?\((.+)\)$/)?.[1]?.split(",").map(Number)
    if (!rgb || (rgb.length > 3 && rgb[3]! <= 0.8)) return undefined
    return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]! < 140
  }
  const surface = (item: Element, target: Element | null) => {
    for (let el: Element | null = target ?? item; el; el = el.parentElement) {
      const style = win.getComputedStyle(el)
      if (style.backgroundImage.includes("gradient(") ||
          el.hasAttribute("data-feather-emphasis")) {
        const ink = isDark(style.color)
        if (ink !== undefined) return ink ? "light" : "dark"
      }
      const dark = isDark(style.backgroundColor)
      if (dark !== undefined) return dark ? "dark" : "light"
    }
    return "dark"
  }
  const paint = () => {
    frame = 0
    if (
      !mounted ||
      !usingMouse ||
      !allowed() ||
      !fine.matches ||
      preferNative.matches
    )
      return reset()
    const item = doc.elementFromPoint(x, y)
    if (
      !item ||
      item.closest(native) ||
      (item.closest("svg") &&
        !item.closest(action) &&
        !item.closest("[data-feather-cursor]"))
    )
      return reset()
    if (item !== over) {
      owner?.removeAttribute("data-feather-point")
      owner = null
      over = item
      const style = win.getComputedStyle(item)
      if (
        ![
          "auto",
          "default",
          "pointer",
          "grab",
          "grabbing",
          "zoom-in",
          "zoom-out",
        ].includes(style.cursor) ||
        win.getComputedStyle(ring).position !== "fixed"
      )
        return reset()
      const parent = item.closest<HTMLElement>("[data-feather-cursor]")
      const target = item.closest(action)
      const guide = target ?? parent
      const shape = target
        ? "action"
        : parent?.dataset.featherCursor ||
          (style.cursor.startsWith("grab")
            ? "drag"
            : style.cursor.startsWith("zoom")
              ? "zoom"
              : "rest")
      ring.dataset.intent = shape
      // Blend only the inner tone. A permanent double keyline preserves
      // contrast through every frame, even over a moving background.
      ring.dataset.surface = surface(item, target)
      ring.hidden = false
      owner = item
      owner.setAttribute("data-feather-point", "")
      if (!guide || guide !== anchor) clearHint()
      if (guide) place(guide, false)
    } else if (anchor) place(anchor, false)
    ring.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)"
  }
  function schedule() {
    if (!frame) frame = win!.requestAnimationFrame(paint)
  }
  const refreshTone = () => {
    if (over && !ring.hidden) ring.dataset.surface = surface(over, over.closest(action))
  }
  const theme = new win.MutationObserver(refreshTone)
  for (const el of [root, doc.body]) {
    if (el) theme.observe(el, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-mode", "data-scheme"],
    })
  }
  win.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", refreshTone, opts)
  doc.addEventListener("transitionend", (event) => {
    if (event.target instanceof win.Element && over && event.target.contains(over) &&
        ["color", "background-color"].includes(event.propertyName)) refreshTone()
  }, opts)
  doc.addEventListener(
    "pointermove",
    (e) => {
      usingMouse = e.pointerType === "mouse"
      if (!usingMouse) return reset()
      x = e.clientX
      y = e.clientY
      schedule()
    },
    opts
  )
  doc.addEventListener(
    "pointerdown",
    (e) => {
      if (anchor) seen.add(anchor)
      clearHint()
      if (e.pointerType !== "mouse") {
        usingMouse = false
        return reset()
      }
      ring.setAttribute("data-pressed", "")
    },
    opts
  )
  doc.addEventListener(
    "pointerup",
    () => ring.removeAttribute("data-pressed"),
    opts
  )
  // Programmatic focus and keyboard navigation can raise the software keyboard
  // before visualViewport emits a resize, or even without a viewport change.
  doc.addEventListener("focusin", (e) => {
    if (e.target instanceof win.Element && e.target.closest(native)) reset()
  }, opts)
  doc.addEventListener("beforetoggle", (e) => {
    if (e.target instanceof win.Element && e.target.matches("dialog,[popover]")) reset()
  }, opts)
  root.addEventListener("pointerleave", reset, opts)
  doc.addEventListener(
    "scroll",
    () => {
      if (anchor) seen.add(anchor)
      clearHint()
      if (usingMouse) schedule()
    },
    opts
  )
  for (const type of [
    "blur",
    "pagehide",
    "dragstart",
    "pointercancel",
    "keydown",
    "visibilitychange",
  ])
    win.addEventListener(type, reset, opts)
  for (const m of [touch, fine, preferNative])
    m.addEventListener("change", reset, opts)
  win.addEventListener("resize", mobileHint, opts)
  win.visualViewport?.addEventListener(
    "resize",
    () => {
      clearHint()
      mobileHint()
    },
    opts
  )
  win.addEventListener("load", mobileHint, opts)
  return () => {
    theme.disconnect()
    scope.abort()
    reset()
    ring.remove()
    hint.remove()
  }
}
