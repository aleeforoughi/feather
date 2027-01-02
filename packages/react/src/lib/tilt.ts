/** Optional, local-only light direction. Use a button[data-feather-tilt] with a
 * stable accessible name. The button exposes aria-pressed and data-feather-tilt-state.
 * No permission request, sensor listener or stored preference on page load. */
const tiltRegistry = Symbol.for("feather.tilt")
type TiltDocument = Document & { [tiltRegistry]?: { users: number; stop: () => void } }
type TiltState = "off" | "requesting" | "on" | "unsupported" | "denied"
const tiltButton = "button[data-feather-tilt]"

export function observeTilt(doc: Document): () => void {
  const host = doc as TiltDocument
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

function trackTilt(doc: Document) {
  const win = doc.defaultView
  if (!win?.matchMedia || !win.requestAnimationFrame) return () => {}
  const root = doc.documentElement
  const motion = win.matchMedia("(prefers-reduced-motion: reduce)")
  const sensor = win.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<PermissionState>
  }) | undefined
  const orientation = win.screen?.orientation
  const reduced = () => motion.matches || root.dataset.motion === "reduced" || doc.body?.dataset.motion === "reduced"
  let state: TiltState = sensor ? "off" : "unsupported"
  let revision = 0
  let frame = 0
  let previous = 0
  let baseline: [number, number] | undefined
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
  const step = (time: number) => {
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
  const bounded = (v: number) => Math.max(-1, Math.min(1, v / 24))
  const move = ({ beta, gamma }: DeviceOrientationEvent) => {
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
  const click = async (event: MouseEvent) => {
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
