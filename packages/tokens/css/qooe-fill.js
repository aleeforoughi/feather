// The moving light of Qooe's holographic fills, for pages that do not run Feather's own (Feather: packages/expression fill.ts, the
// same path and glide). It writes --fill-x and --fill-y (-1 to 1) on the root and sleeps at rest. Touch and reduced motion: still.
(() => {
  const root = document.documentElement
  if (window.qooeFill) return
  window.qooeFill = true
  const allowed = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)")
  const REST = 0.002, SETTLE = 160
  let tx = 0, ty = 0, mx = 0, my = 0, x = 0, y = 0, frame = 0, last = 0
  const draw = now => {
    // Two followers in a row: it starts softly and lands softly, at the same speed on any screen.
    const k = 1 - Math.exp(-Math.min(now - last, 64) / SETTLE)
    last = now
    mx += (tx - mx) * k; my += (ty - my) * k
    x += (mx - x) * k; y += (my - y) * k
    const rest = Math.max(Math.abs(tx - x), Math.abs(ty - y), Math.abs(tx - mx), Math.abs(ty - my)) < REST
    if (rest) { x = mx = tx; y = my = ty }
    root.style.setProperty("--fill-x", x.toFixed(3))
    root.style.setProperty("--fill-y", y.toFixed(3))
    frame = rest ? 0 : requestAnimationFrame(draw)
  }
  const wake = () => {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(draw)
  }
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || !allowed.matches) return
    tx = e.clientX / innerWidth * 2 - 1
    ty = e.clientY / innerHeight * 2 - 1
    wake()
  }, { passive: true })
  root.addEventListener("pointerleave", () => { tx = ty = 0; if (allowed.matches) wake() })
  allowed.addEventListener("change", () => { if (!allowed.matches) { tx = ty = 0; wake() } })

})()
;(() => {
/** A direct label separates the words from any trailing controls or notes.
 * A plain row or wrapping Button can instead contain text and inline emphasis. */
const textRowSelector = '[data-feather-row], [data-slot="button"].control-wrap'
const textLabelSelector = ":scope > [data-feather-label-text]"
const textLinesAttribute = "data-feather-lines"
const textRowRegistry = Symbol.for("feather.textRows")




/** Count actual lines, not fragments. Bidi runs and nested emphasis can produce
 * several rectangles on a single baseline. Ignore empty or unpainted labels. */
function measureLines(row         , label         , range       ) {
  if ((row               ).isContentEditable) return null
  const vertical =
    row.ownerDocument.defaultView .getComputedStyle(label).writingMode !==
    "horizontal-tb"
  let first
  const visit = (node      )          => {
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
      const el = node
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
function observeTextRows(doc          ) {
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

function trackTextRows(doc          ) {
  const win = doc.defaultView
  if (!win?.ResizeObserver || !win.MutationObserver) return () => {}
  const range = doc.createRange()
  const rows = new Map






   ()
  const dirty = new Set         ()
  let frame = 0
  let stopped = false
  const write = (row         , value               ) => {
    if (row.getAttribute(textLinesAttribute) === value) return
    if (value === null) row.removeAttribute(textLinesAttribute)
    else row.setAttribute(textLinesAttribute, value)
  }
  const flush = () => {
    frame = 0
    // Read every dirty row before any write. Neither the attribute nor its
    // alignment styles are part of the mutation filter below.
    const results                             = []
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
  const queue = (row                ) => {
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
  const register = (row         ) => {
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
  const discover = (root         ) => {
    if (root.matches(textRowSelector)) register(root)
    for (const row of root.querySelectorAll(textRowSelector)) register(row)
  }
  const release = (row         ) => {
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
          if (node.nodeType === 1 && node.isConnected) discover(node           )
        removed ||= Array.from(change.removedNodes).some(
          (node) => node.nodeType === 1
        )
      } else {
        const target = change.target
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
  const rootType = (el             ) => {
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
      const el = record.target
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

  observeTextRows(document)
})()

;(() => {
/** One coordinator for React, portals and static markup, even across bundles. */
const adaptiveRegistry = Symbol.for("feather.layout")




function observeLayout(doc            ) {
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

function watchLayout(doc          ) {
  const win = doc.defaultView
  if (!win?.ResizeObserver || !win.MutationObserver) return () => {}
  const root = doc.documentElement
  const media = win.matchMedia("(prefers-reduced-motion: reduce)")
  const selector = "[data-feather-flow], [data-feather-reflow]"
  const groups = new Map                           ()
  const previous = new WeakMap


   ()
  const animations = new Map                        ()
  const cancel = (item             ) => {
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
    const changed = new Set         ()
    for (const { target } of entries) {
      if (groups.has(target)) changed.add(target)
      if (target.parentElement && groups.has(target.parentElement))
        changed.add(target.parentElement)
    }
    const updates                 = []
    for (const group of changed) {
      const time = win
        .getComputedStyle(group)
        .getPropertyValue("--feather-reflow-time")
        .trim()
      const duration = parseFloat(time) * (time.endsWith("ms") ? 1 : 1000)
      const items = groups.get(group)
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
  const clear = (group         ) => {
    layout.unobserve(group)
    for (const item of groups.get(group) ?? []) {
      if (!groups.has(item)) layout.unobserve(item)
      previous.delete(item)
      cancel(item)
    }
    groups.delete(group)
  }
  function refresh(group         ) {
    if (!group.matches(selector) || !group.isConnected) return clear(group)
    const items = new Set(
      Array.from(group.children).filter(
        (el)                    => el instanceof win .HTMLElement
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
    const dirty = new Set         ()
    let removed = false
    for (const record of records) {
      const target = record.target
      if (groups.has(target) || target.matches(selector)) dirty.add(target)
      for (const node of record.addedNodes)
        if (node.nodeType === 1) {
          const added = node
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

  observeLayout(document)
})()

;(() => {
/**
 * Progressive enhancement for rows with an existing, visible options
 * button. Never synthesize a tap, intercept scrolling or touch a form field.
 * A short hold reveals the same detail as hover. Release after a longer
 * hold opens options. Moving off, scrolling or another finger cancels it.
 */
const gesturesRegistry = Symbol.for("feather.gestures")




function observeGestures(doc             ) {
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

function installGestures(doc          ) {
  const win = doc.defaultView
  if (!win?.PointerEvent) return () => {}
  const scope = new win.AbortController()
  const options = { capture: true, passive: true, signal: scope.signal }
  const row = "[data-feather-hold]"
  const menu =
    'button[data-feather-options]:is([aria-haspopup="menu"],[aria-haspopup="true"]):not(:disabled,[aria-disabled=true])'
  const optionsButton = (target         ) => {
    const button = target.querySelector                   (menu)
    if (!button || button.closest(row) !== target || button.closest("[hidden],[inert]")) return null
    return button.getClientRects().length && win.getComputedStyle(button).visibility === "visible" ? button : null
  }
  let active





           = null
  let peek = 0,
    ready = 0,
    expiry = 0
  let suppress                     = null
  const clear = () => {
    win.clearTimeout(peek)
    win.clearTimeout(ready)
    active?.target.removeAttribute("data-feather-held")
    active = null
  }
  const open = (button                   ) => {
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
      const target = e.target.closest             (row)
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

  observeGestures(document)
})()

;(() => {
/** Optional, local-only light direction. Use a button[data-feather-tilt] with a
 * stable accessible name. The button exposes aria-pressed and data-feather-tilt-state.
 * No permission request, sensor listener or stored preference on page load. */
const tiltRegistry = Symbol.for("feather.tilt")


const tiltButton = "button[data-feather-tilt]"

function observeTilt(doc          )             {
  const host = doc
  const shared = host[tiltRegistry] ??= { users: 0, stop: trackTilt(doc) }
  shared.users++
  let released = false
  return () => {
    if (released) return
    released = true
    if (--shared.users) return
    shared.stop()
    delete host[tiltRegistry]
  }
}

function trackTilt(doc          ) {
  const win = doc.defaultView
  if (!win?.matchMedia || !win.requestAnimationFrame) return () => {}
  const root = doc.documentElement
  const motion = win.matchMedia("(prefers-reduced-motion: reduce)")
  const sensor = win.DeviceOrientationEvent


  const orientation = win.screen?.orientation
  const reduced = () => motion.matches || root.dataset.motion === "reduced" || doc.body?.dataset.motion === "reduced"
  let state            = sensor ? "off" : "unsupported"
  let revision = 0
  let frame = 0
  let previous = 0
  let baseline
  let x = 0, y = 0, goalX = 0, goalY = 0
  let painted = false
  const sync = () => {
    for (const button of doc.querySelectorAll(tiltButton)) {
      button.setAttribute("aria-pressed", String(state === "on"))
      button.setAttribute("data-feather-tilt-state", state)
    }
  }
  const reset = () => {
    if (frame) win.cancelAnimationFrame(frame)
    frame = previous = x = y = goalX = goalY = 0
    baseline = undefined
    if (painted) {
      root.style.removeProperty("--fill-x")
      root.style.removeProperty("--fill-y")
      painted = false
    }
  }
  const step = (time        ) => {
    frame = 0
    const delta = previous ? Math.min(time - previous, 64) : 16
    const weight = 1 - Math.exp(-delta / 120)
    x += (goalX - x) * weight
    y += (goalY - y) * weight
    if (Math.max(Math.abs(x - goalX), Math.abs(y - goalY)) > 0.002) {
      frame = win.requestAnimationFrame(step)
      previous = time
    } else {
      x = goalX
      y = goalY
      previous = 0
    }
    root.style.setProperty("--fill-x", x.toFixed(3))
    root.style.setProperty("--fill-y", y.toFixed(3))
    painted = true
  }
  const bounded = (v        ) => Math.max(-1, Math.min(1, v / 24))
  const move = ({ beta, gamma }                        ) => {
    if (beta == null || gamma == null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return
    // Calibrate to the user's resting angle. Take the shortest arc at ±180°.
    if (!baseline) { baseline = [gamma, beta]; return }
    const dx = gamma - baseline[0]
    const dy = ((beta - baseline[1] + 540) % 360) - 180
    const a = (orientation?.angle ?? win.orientation ?? 0) * Math.PI / 180
    const nextX = bounded(dx * Math.cos(a) + dy * Math.sin(a))
    const nextY = bounded(dy * Math.cos(a) - dx * Math.sin(a))
    if (Math.abs(nextX - goalX) < 0.01 && Math.abs(nextY - goalY) < 0.01) return
    goalX = nextX
    goalY = nextY
    if (!frame) frame = win.requestAnimationFrame(step)
  }
  const update = () => {
    win.removeEventListener("deviceorientation", move)
    reset()
    if (reduced() && (state === "on" || state === "requesting")) {
      revision++
      state = "off"
    }
    if (state === "on" && !doc.hidden) win.addEventListener("deviceorientation", move, { passive: true })
    sync()
  }
  const click = async (event            ) => {
    if (!event.isTrusted || !(event.target instanceof win.Element)) return
    const button = event.target.closest(tiltButton)
    if (!button || button.matches(':disabled, [aria-disabled="true"]')) return
    const ticket = ++revision
    if (!sensor || doc.hidden || reduced() || state === "on" || state === "requesting") {
      state = sensor ? "off" : "unsupported"
      update()
      return
    }
    state = "requesting"
    sync()
    try {
      // iOS requires the invocation itself within the trusted activation.
      const result = sensor.requestPermission ? await sensor.requestPermission() : "granted"
      if (ticket !== revision) return
      state = result === "granted" ? "on" : "denied"
    } catch {
      if (ticket !== revision) return
      state = "denied"
    }
    update()
  }
  const preferences = new win.MutationObserver(update)
  preferences.observe(root, { attributeFilter: ["data-motion"] })
  if (doc.body) preferences.observe(doc.body, { attributeFilter: ["data-motion"] })
  // A settings dialog can unmount while the effect is on.
  const mounts = new win.MutationObserver(changes => {
    for (const change of changes) for (const node of change.addedNodes) {
      if (node instanceof win.Element && (node.matches(tiltButton) || node.querySelector(tiltButton))) {
        sync()
        return
      }
    }
  })
  mounts.observe(root, { childList: true, subtree: true })
  doc.addEventListener("click", click)
  doc.addEventListener("visibilitychange", update)
  motion.addEventListener("change", update)
  orientation?.addEventListener("change", reset)
  win.addEventListener("orientationchange", reset)
  sync()
  return () => {
    revision++
    preferences.disconnect()
    mounts.disconnect()
    doc.removeEventListener("click", click)
    doc.removeEventListener("visibilitychange", update)
    motion.removeEventListener("change", update)
    orientation?.removeEventListener("change", reset)
    win.removeEventListener("orientationchange", reset)
    win.removeEventListener("deviceorientation", move)
    reset()
    state = "off"
    sync()
  }
}

  observeTilt(document)
})()

;(() => {
/** A single visual guide per document. Keeps the real hit point, focus,
 * reading order and native controls intact. Never samples images or video. */
const cursorRegistry = Symbol.for("feather.cursor-guide")
const scrollKey = "feather.guide.scroll.v1"
const scrollShown = Symbol.for(scrollKey)





function observeCursor(doc            ) {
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

function installCursor(doc            ) {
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
  function illustrate(host             ) {
    const kind = host.dataset.featherGesture
    const intent = host.dataset.featherCursor
    const gesture =
      kind && Object.hasOwn(gestures, kind)
        ? (kind                         )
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
  let owner                 = null,
    over                 = null
  let x = 0,
    y = 0,
    frame = 0,
    timeout = 0
  let usingMouse = false,
    mounted = false
  const seen = new WeakSet         ()
  let anchor                 = null
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
  const isScroll = (el                ) =>
    el?.getAttribute("data-feather-cursor") === "scroll"
  try {
    if (win.localStorage.getItem(scrollKey)) doc[scrollShown] = true
  } catch {
    /* A sandboxed or private document can still remember locally. */
  }
  const remember = (el         ) => {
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
  const place = (el         , mobile         ) => {
    const host = el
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
    const setAt = (a        , b        ) => {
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
    const host = doc.querySelector             ("[data-feather-guide-touch]")
    if (
      host &&
      !win .scrollY &&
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
  const isDark = (value        ) => {
    const rgb = value
      .match(/^rgba?\((.+)\)$/)?.[1]
      ?.split(",")
      .map(Number)
    if (!rgb || (rgb.length > 3 && rgb[3]  <= 0.8)) return undefined
    return 0.2126 * rgb[0]  + 0.7152 * rgb[1]  + 0.0722 * rgb[2]  < 140
  }
  const surface = (item         , target                ) => {
    for (let el                 = target ?? item; el; el = el.parentElement) {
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
      const parent = item.closest             ("[data-feather-cursor]")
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
    if (!frame) frame = win .requestAnimationFrame(paint)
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

  observeCursor(document)
})()

;(() => {
  if (window.qooePrimary) return
/** One emphasis owner per document, independent of how many roots or portals it has.
 * Ranking never dispatches an event, changes focus or changes a control's enabled state.
 */
const primary = '[data-feather-primary], [data-slot="button"][data-variant="default"], .btn.primary, .btn-primary, button.primary, a.primary, button.bg-primary, a.bg-primary, [role="button"].bg-primary, [data-slot="badge"][data-variant="default"], [data-slot="badge"][data-variant="attention"]'
const region = '[data-feather-scope], [data-next-step], [data-slot="card"], [data-feather-card], .whoush-widget, form, [role="dialog"], dialog, section, aside, header, footer, nav, main, [role="log"]'
const waiting = '[data-feather-priority="required"], [data-focus="1"], [data-needs-answer="true"], [role="alertdialog"]'
const registry = new WeakMap                                               ()
function followPrimary(doc          ) {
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
function track(doc          ) {
  const win = doc.defaultView
  let point                 = null
  let mode                                 = "touch"
  let frame = 0
  let refresh = true
  let controls            = []
  const owned = new Set         ()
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
    let next                 = null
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
  const pointer = (event              ) => {
    mode = event.pointerType === "touch" ? "touch" : "mouse"
    point = mode === "mouse" && event.target instanceof Element ? event.target : null
    schedule()
  }
  const leave = (event              ) => { if (!event.relatedTarget) { point = null; schedule() } }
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
  window.qooePrimary = followPrimary(document)
})()
