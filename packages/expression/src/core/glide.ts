// The glide: the one motion of everything that follows the pointer (docs/visual-system.md section 14.2, "Following").
// A soft lead-in feeds a critically damped spring, so a follower eases out of rest, eases into place and never
// overshoots, even when its target jumps mid-way. It is solved exactly per frame: the same path at 60, 90 or 120Hz.
// Each follower names how it follows; the time comes from the theme.
import { HOUSE, ms } from "./motion"

/** `ambient`: light, depth, tilt and fields, which settle in the scene duration. `attached`: what travels with the
 * pointer (a cursor label, a hover preview, a magnetic control), which stays close: the large duration. */
export type FollowKind = "ambient" | "attached"
const VAR: Record<FollowKind, string> = { ambient: "--duration-scene", attached: "--duration-large" }

/** How long a follower takes to settle, in ms, from the theme at `el`. */
export function followTime(kind: FollowKind, el?: Element | null): number {
  const raw = typeof window === "undefined" ? null : getComputedStyle(el ?? document.documentElement).getPropertyValue(VAR[kind])
  return ms(raw) || HOUSE.follow[kind]
}

/** The spring's stiffness times its settling time: at 6, a jump is 95% covered in about nine tenths of the time. */
const STIFFNESS = 6
/** How much quicker than the spring the lead-in is. */
const LEAD = 1.6

export interface Glide<T extends readonly number[]> {
  /** Where the follower is now. Read it; never write to it. */
  readonly at: T
  /** Moves toward `target` by one frame of `deltaMs`; true once it rests there (within `rest`), exactly on it. */
  step(target: T, deltaMs: number, settleMs: number, rest: number): boolean
  /** Puts the follower somewhere at once, at rest. */
  set(at: T): void
}

/** A follower of any number of axes (x and y share one motion). */
export function createGlide<T extends readonly number[]>(start: T): Glide<T> {
  let at = [...start]
  let lead = [...start]
  let speed = start.map(() => 0)
  const put = (to: readonly number[]) => {
    at = [...to]
    lead = [...to]
    speed = to.map(() => 0)
  }
  return {
    get at() {
      return at as unknown as T
    },
    step(target, deltaMs, settleMs, rest) {
      if (settleMs <= 0) {
        put(target)
        return true
      }
      const dt = Math.max(0, deltaMs)
      const k = STIFFNESS / settleMs
      const m = k * LEAD
      const fade = Math.exp(-k * dt)
      const leadFade = Math.exp(-m * dt)
      let resting = true
      for (let i = 0; i < target.length; i++) {
        // The closed form of the spring following its fading lead-in, all measured from the target.
        const ahead = lead[i] - target[i]
        const a = ahead / (LEAD - 1) ** 2
        const b = at[i] - target[i] - a
        const c = speed[i] + m * a + k * b
        lead[i] = target[i] + ahead * leadFade
        at[i] = target[i] + a * leadFade + (b + c * dt) * fade
        speed[i] = (c - k * (b + c * dt)) * fade - m * a * leadFade
        // At rest: there, led there, and with less than `rest` still to travel.
        if (Math.abs(target[i] - at[i]) >= rest || Math.abs(target[i] - lead[i]) >= rest || Math.abs(speed[i]) / k >= rest) resting = false
      }
      if (resting) put(target)
      return resting
    },
    set: put,
  }
}
