import { afterEach, describe, expect, it } from "vitest"
import { createGlide, followTime } from "./glide"

const root = document.documentElement
afterEach(() => root.removeAttribute("style"))

/** The path to 1 at a steady frame time. */
const path = (frame: number, until = 2000, settle = 900) => {
  const g = createGlide<[number]>([0])
  const at: number[] = [0]
  for (let t = frame; t <= until; t += frame) {
    g.step([1], frame, settle, 1e-3)
    at.push(g.at[0])
  }
  return at
}

describe("createGlide", () => {
  it("eases out of rest and into place, without overshoot", () => {
    const at = path(1000 / 60)
    const steps = at.slice(1).map((v, i) => v - at[i])
    expect(steps[0]).toBeLessThan(0.01)
    expect(Math.max(...steps)).toBeLessThan(0.05)
    expect(Math.max(...at)).toBeLessThanOrEqual(1)
    expect(steps.every((s) => s >= 0)).toBe(true)
    expect(at.at(-1)).toBe(1)
  })
  it("covers 95% within its settling time", () => {
    const at = path(10)
    expect(at[90]).toBeGreaterThan(0.95)
    expect(at[30]).toBeLessThan(0.6)
  })
  it("runs the same path at 30, 60 and 120 frames a second", () => {
    const [slow, mid, fast] = [path(1000 / 30), path(1000 / 60), path(1000 / 120)]
    for (const t of [6, 12, 20]) {
      expect(slow[t]).toBeCloseTo(fast[t * 4], 9)
      expect(mid[t * 2]).toBeCloseTo(fast[t * 4], 9)
    }
  })
  it("turns round without a jump when its target moves", () => {
    const g = createGlide<[number, number]>([0, 0])
    let before = 0
    let largest = 0
    for (let i = 0; i < 120; i++) {
      g.step([Math.floor(i / 6) % 2 ? 1 : -1, 0], 16, 900, 1e-3)
      largest = Math.max(largest, Math.abs(g.at[0] - before))
      before = g.at[0]
    }
    expect(largest).toBeLessThan(0.05)
    expect(g.at[1]).toBe(0)
  })
  it("rests exactly on its target, is placed at once, and a zero time does not divide by zero", () => {
    const g = createGlide<[number, number]>([0, 0])
    expect(g.step([3, 4], 16, 900, 0.05)).toBe(false)
    g.set([3, 4])
    expect(g.step([3, 4], 16, 900, 0.05)).toBe(true)
    expect(g.step([5, 6], 0, 0, 0.05)).toBe(true)
    expect(g.at).toEqual([5, 6])
  })
})

describe("followTime", () => {
  it("takes its time from the theme, with the house values when there is none", () => {
    expect([followTime("ambient"), followTime("attached")]).toEqual([900, 420])
    root.style.setProperty("--duration-scene", "1.2s")
    root.style.setProperty("--duration-large", "300ms")
    expect([followTime("ambient"), followTime("attached")]).toEqual([1200, 300])
  })
})
