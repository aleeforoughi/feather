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
