// Magnetic and Cursor (both optional): only for a fine pointer, never under reduced motion, and the native cursor
// always stays visible. The magnetic pull is about 0.15 (Carter Ogunsola) and meant for one or two primary controls,
// never body links. Both glide (glide.ts) on the one clock and stop it at rest.
import { clock, type Clock } from "./clock"
import { createGlide, followTime } from "./glide"
import { loudnessOf, type Loudness } from "./loudness"
import { prefersReducedMotion } from "./motion"

export const MAGNETIC_STRENGTH = 0.15
const REST = 0.05

/** Whether pointer effects may run here: a fine pointer, with motion allowed. */
export function pointerEffectsAllowed(el?: Element | null): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  return window.matchMedia("(pointer: fine)").matches && !prefersReducedMotion(el)
}

/** Pulls an element toward the pointer while it is over it. Returns the cleanup. */
export function magnetic(el: HTMLElement, { strength = MAGNETIC_STRENGTH, on = clock }: { strength?: number; on?: Clock } = {}): () => void {
  if (!pointerEffectsAllowed(el)) return () => {}
  const k = Math.min(0.3, Math.max(0, strength))
  let target: [number, number] = [0, 0]
  const glide = createGlide(target)
  let settle = 0
  let remove: (() => void) | null = null
  const apply = () => {
    const [x, y] = glide.at
    el.style.translate = x === 0 && y === 0 ? "" : `${x.toFixed(2)}px ${y.toFixed(2)}px`
  }
  const step = (_time: number, delta: number) => {
    if (glide.step(target, delta, settle, REST)) {
      remove?.()
      remove = null
    }
    apply()
  }
  const wake = () => {
    if (remove) return
    settle = followTime("attached", el)
    remove = on.add(step)
  }
  const move = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    target = [(e.clientX - (r.left + r.width / 2)) * k, (e.clientY - (r.top + r.height / 2)) * k]
    wake()
  }
  const leave = () => {
    target = [0, 0]
    wake()
  }
  el.addEventListener("pointermove", move)
  el.addEventListener("pointerleave", leave)
  return () => {
    el.removeEventListener("pointermove", move)
    el.removeEventListener("pointerleave", leave)
    remove?.()
    glide.set([0, 0])
    apply()
  }
}

/** A follower that trails the pointer (it glides). It is decoration: the native cursor stays. Returns the cleanup. */
export function follow(follower: HTMLElement, { on = clock }: { on?: Clock } = {}): () => void {
  if (!pointerEffectsAllowed(follower)) return () => {}
  let target: [number, number] | null = null
  const glide = createGlide<[number, number]>([0, 0])
  let settle = 0
  let remove: (() => void) | null = null
  const step = (_time: number, delta: number) => {
    if (!target) return
    const resting = glide.step(target, delta, settle, REST)
    follower.style.translate = `${glide.at[0].toFixed(1)}px ${glide.at[1].toFixed(1)}px`
    if (resting) {
      remove?.()
      remove = null
    }
  }
  const move = (e: PointerEvent) => {
    // The first move places the follower under the pointer; from then on it glides.
    if (!target) glide.set([e.clientX, e.clientY])
    target = [e.clientX, e.clientY]
    follower.dataset.state = "active"
    if (remove) return
    settle = followTime("attached", follower)
    remove = on.add(step)
  }
  const out = () => {
    follower.dataset.state = "idle"
  }
  window.addEventListener("pointermove", move, { passive: true })
  document.addEventListener("pointerleave", out)
  return () => {
    window.removeEventListener("pointermove", move)
    document.removeEventListener("pointerleave", out)
    remove?.()
  }
}

/** Whether the richer pointer patterns (cursor states, tilt, field, trail) may run at `el`: a hovering fine pointer,
 * motion allowed, and the loudness at least `min`. A touch screen, reduced motion or a quieter page leaves it all off. */
export function pointerAllowedAt(el: Element | null | undefined, min: Loudness): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return false
  return !prefersReducedMotion(el) && loudnessOf(el) >= min
}

/** Fields: the pointer never drives these. */
export const POINTER_FIELDS = "input, textarea, select, [contenteditable]"

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
