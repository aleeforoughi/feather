// The moving light of a gradient primary (docs/visual-system.md section 5). One follower for the page writes --fill-x and
// --fill-y on the root, so every primary fill shares one light and moves together. It glides like everything else that
// follows the pointer, sleeps at rest, and never starts for a theme without a gradient, a touch screen or reduced motion.
import { clock, type Clock } from "./clock"
import { createGlide, followTime } from "./glide"
import { pointerEffectsAllowed } from "./pointer"

const REST = 0.002
const running = new WeakMap<Clock, { users: number; stop: () => void }>()

function start(on: Clock): () => void {
  const root = document.documentElement
  let target: [number, number] = [0, 0]
  const glide = createGlide(target)
  let settle = 0
  let remove: (() => void) | null = null
  const step = (_time: number, delta: number) => {
    if (glide.step(target, delta, settle, REST)) {
      remove?.()
      remove = null
    }
    root.style.setProperty("--fill-x", glide.at[0].toFixed(3))
    root.style.setProperty("--fill-y", glide.at[1].toFixed(3))
  }
  const wake = () => {
    if (remove) return
    const fill = getComputedStyle(root).getPropertyValue("--primary-fill").trim()
    if (!fill || fill === "none" || !pointerEffectsAllowed(root)) return
    settle = followTime("ambient", root)
    remove = on.add(step)
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return
    target = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1]
    wake()
  }
  const leave = () => {
    target = [0, 0]
    wake()
  }
  window.addEventListener("pointermove", move, { passive: true })
  root.addEventListener("pointerleave", leave)
  return () => {
    window.removeEventListener("pointermove", move)
    root.removeEventListener("pointerleave", leave)
    remove?.()
    root.style.removeProperty("--fill-x")
    root.style.removeProperty("--fill-y")
  }
}

/** Starts the page's moving light, once however many ask for it. Returns the cleanup; the last one stops it. */
export function fillGlide({ on = clock }: { on?: Clock } = {}): () => void {
  if (typeof window === "undefined") return () => {}
  const light = running.get(on) ?? { users: 0, stop: start(on) }
  running.set(on, light)
  light.users++
  let done = false
  return () => {
    if (done) return
    done = true
    if (--light.users > 0) return
    light.stop()
    running.delete(on)
  }
}
