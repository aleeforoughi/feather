/** A single visual guide per document. Keeps the real hit point, focus,
 * reading order and native controls intact. Never samples images or video. */
const cursorRegistry = Symbol.for("feather.cursor-guide")
const scrollKey = "feather.guide.scroll.v1"
const scrollShown = Symbol.for(scrollKey)
type CursorRoot = Document & {
  [scrollShown]?: boolean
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

function installCursor(doc: CursorRoot) {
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
  // One accessible instruction lives in the page. These stroke-only
  // illustrations duplicate no text and never capture a touch.
  const gestures = {
    swipe: "M5 3v11m-3-8 3-3 3 3M2 11l3 3 3-3",
    drag: "M3 5h16M6 2 3 5l3 3m10-6 3 3-3 3",
    pinch: "M3 3h5M3 3v5m0-5 5 5m9-5h5m0 0v5m0-5-5 5",
    tap: "M6 11a6 6 0 1 1 12 0",
    hold: "M6 11a6 6 0 1 1 12 0M9 3h6",
  }
  function illustrate(host: HTMLElement) {
    const kind = host.dataset.featherGesture
    const intent = host.dataset.featherCursor
    const gesture =
      kind && Object.hasOwn(gestures, kind)
        ? (kind as keyof typeof gestures)
        : intent === "scroll"
          ? "swipe"
          : intent === "zoom"
            ? "pinch"
            : intent === "drag"
              ? "drag"
              : host.hasAttribute("data-feather-hold")
                ? "hold"
                : "tap"
    const ns = "http://www.w3.org/2000/svg"
    const svg = doc.createElementNS(ns, "svg")
    svg.setAttribute("viewBox", "0 0 24 24")
    svg.setAttribute("focusable", "false")
    svg.setAttribute("data-feather-gesture", gesture)
    const cue = doc.createElementNS(ns, "path")
    cue.setAttribute("d", gestures[gesture])
    const hand = doc.createElementNS(ns, "path")
    hand.setAttribute(
      "d",
      gesture === "pinch"
        ? "M9 14V9a1.5 1.5 0 0 1 3 0v4l3-5a1.5 1.5 0 0 1 2.6 1.5L16 13l3 1q2 1 1 4l-2 4H9l-4-6q-1-3 2-2l2 2z"
        : "M10.5 16V9a1.5 1.5 0 0 1 3 0v4l5 1q3 .6 2 4l-1.5 4h-9l-4-5q-1-2.5 1.5-2.5z"
    )
    svg.append(cue, hand)
    hint.prepend(svg)
  }
  const editing =
    "input,textarea,select,option,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox],[role=searchbox]"
  const popup =
    "dialog[open],[popover],[role=dialog],[role=alertdialog],[role=menu],[role=listbox]"
  const native =
    editing +
    "," +
    popup +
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
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
  const isScroll = (el: Element | null) =>
    el?.getAttribute("data-feather-cursor") === "scroll"
  try {
    if (win.localStorage.getItem(scrollKey)) doc[scrollShown] = true
  } catch {
    /* A sandboxed or private document can still remember locally. */
  }
  const remember = (el: Element) => {
    if (!isScroll(el) || doc[scrollShown]) return
    doc[scrollShown] = true
    try {
      win.localStorage.setItem(scrollKey, "1")
    } catch {
      /* No storage required. */
    }
  }
  const clearHint = () => {
    if (isScroll(anchor) && ring.dataset.intent === "scroll")
      ring.dataset.intent = "rest"
    delete hint.dataset.leaving
    hint.hidden = true
    win.clearTimeout(timeout)
    anchor = null
  }
  const dismiss = () => {
    if (!anchor) return
    seen.add(anchor)
    if (ring.dataset.intent === "scroll") ring.dataset.intent = "rest"
    anchor = null
    win.clearTimeout(timeout)
    if (reduced.matches || !hint.animate) return clearHint()
    hint.dataset.leaving = ""
    // CSS owns the duration. Even when animations are disabled, finish.
    void Promise.allSettled(hint.getAnimations().map((a) => a.finished)).then(
      () => {
        if (!anchor && hint.hasAttribute("data-leaving")) clearHint()
      }
    )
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
    if (isScroll(el) && doc[scrollShown] && anchor !== el) return
    if (!text || seen.has(el) || (!allowed() && !mobile)) return clearHint()
    if (anchor !== el || hint.hasAttribute("data-touch") !== mobile) {
      clearHint()
      anchor = el
      hint.toggleAttribute("data-touch", mobile)
      hint.textContent = text
      if (mobile) illustrate(host)
      hint.hidden = false
      timeout = win.setTimeout(dismiss, 4500)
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
      remember(el)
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
        [
          action,
          editing,
          popup,
          "header,footer,nav,h1,h2,h3,p,[role=banner],[data-composer],[data-feather-reserve]",
        ].join(",")
      )
    )
      .filter((item) => {
        if (item.closest("[hidden],[inert]")) return false
        if (item.checkVisibility)
          return item.checkVisibility({
            visibilityProperty: true,
            opacityProperty: true,
          })
        const style = win.getComputedStyle(item)
        return style.visibility === "visible" && style.opacity !== "0"
      })
      .map((item) => item.getBoundingClientRect())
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
    // A late image load or resize must not clear a mouse hint shown
    // before window.load. The one-time cue would be lost for this origin.
    if (usingMouse) return
    if (
      !mounted ||
      !touch.matches ||
      doc.hidden ||
      doc.activeElement?.closest(editing + "," + popup)
    )
      return clearHint()
    const host = doc.querySelector<HTMLElement>("[data-feather-guide-touch]")
    if (
      host &&
      !win!.scrollY &&
      !seen.has(host) &&
      !hint.hasAttribute("data-leaving")
    )
      place(host, true)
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
    const rgb = value
      .match(/^rgba?\((.+)\)$/)?.[1]
      ?.split(",")
      .map(Number)
    if (!rgb || (rgb.length > 3 && rgb[3]! <= 0.8)) return undefined
    return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]! < 140
  }
  const surface = (item: Element, target: Element | null) => {
    for (let el: Element | null = target ?? item; el; el = el.parentElement) {
      const style = win.getComputedStyle(el)
      if (
        style.backgroundImage.includes("gradient(") ||
        el.hasAttribute("data-feather-emphasis")
      ) {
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
      ring.dataset.intent =
        shape === "scroll" && doc[scrollShown] && anchor !== parent
          ? "rest"
          : shape
      // Blend only the inner tone. A permanent double keyline preserves
      // contrast through every frame, even over a moving background.
      ring.dataset.surface = surface(item, target)
      ring.hidden = false
      owner = item
      owner.setAttribute("data-feather-point", "")
      if (anchor && guide !== anchor) clearHint()
      if (guide && !hint.hasAttribute("data-leaving")) place(guide, false)
    } else if (anchor) place(anchor, false)
    ring.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)"
  }
  function schedule() {
    if (!frame) frame = win!.requestAnimationFrame(paint)
  }
  const refreshTone = () => {
    if (over && !ring.hidden)
      ring.dataset.surface = surface(over, over.closest(action))
  }
  // Support a route or a Storybook story mounted after the provider.
  const routes = new win.MutationObserver((records) => {
    if (anchor && !anchor.isConnected) clearHint()
    if (anchor || hint.hasAttribute("data-leaving") || !touch.matches) return
    for (const change of records) {
      for (const node of change.addedNodes) {
        if (
          node instanceof win.Element &&
          (node.hasAttribute("data-feather-guide-touch") ||
            node.querySelector("[data-feather-guide-touch]"))
        )
          return mobileHint()
      }
    }
  })
  routes.observe(root, { childList: true, subtree: true })
  const theme = new win.MutationObserver(refreshTone)
  for (const el of [root, doc.body]) {
    if (el)
      theme.observe(el, {
        attributes: true,
        attributeFilter: ["class", "data-theme", "data-mode", "data-scheme"],
      })
  }
  win
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", refreshTone, opts)
  doc.addEventListener(
    "transitionend",
    (event) => {
      if (
        event.target instanceof win.Element &&
        over &&
        event.target.contains(over) &&
        ["color", "background-color"].includes(event.propertyName)
      )
        refreshTone()
    },
    opts
  )
  doc.addEventListener(
    "pointermove",
    (e) => {
      usingMouse = e.pointerType === "mouse"
      if (!usingMouse) {
        owner?.removeAttribute("data-feather-point")
        owner = over = null
        ring.hidden = true
        return
      }
      x = e.clientX
      y = e.clientY
      schedule()
    },
    opts
  )
  doc.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "mouse") {
        owner?.removeAttribute("data-feather-point")
        owner = over = null
        usingMouse = false
        ring.hidden = true
        if (
          !isScroll(anchor) ||
          (e.target instanceof win.Element && e.target.closest(action))
        )
          dismiss()
        return
      }
      dismiss()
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
  doc.addEventListener(
    "focusin",
    (e) => {
      if (e.target instanceof win.Element && e.target.closest(native)) reset()
    },
    opts
  )
  doc.addEventListener(
    "beforetoggle",
    (e) => {
      if (
        e.target instanceof win.Element &&
        e.target.matches("dialog,[popover]")
      )
        reset()
    },
    opts
  )
  root.addEventListener(
    "pointerleave",
    (e) => {
      if (e.pointerType === "mouse") reset()
    },
    opts
  )
  doc.addEventListener(
    "pointercancel",
    (e) => {
      if (e.pointerType === "mouse") reset()
      else dismiss()
    },
    opts
  )
  doc.addEventListener(
    "wheel",
    (e) => {
      if (isScroll(anchor) && e.deltaY && !e.ctrlKey) dismiss()
    },
    opts
  )
  doc.addEventListener(
    "scroll",
    () => {
      dismiss()
      if (usingMouse) schedule()
    },
    opts
  )
  for (const type of [
    "blur",
    "pagehide",
    "dragstart",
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
      if (!hint.hasAttribute("data-leaving")) mobileHint()
    },
    opts
  )
  win.addEventListener("load", mobileHint, opts)
  win.addEventListener(
    "storage",
    (event) => {
      if (event.key === scrollKey && event.newValue) {
        doc[scrollShown] = true
        if (isScroll(anchor)) dismiss()
      }
    },
    opts
  )
  return () => {
    routes.disconnect()
    theme.disconnect()
    scope.abort()
    reset()
    ring.remove()
    hint.remove()
  }
}
