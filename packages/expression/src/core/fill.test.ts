import { afterEach, describe, expect, it } from "vitest"
import { fakeFrames, mockMedia, REDUCED } from "../test/helpers"
import { createClock } from "./clock"
import { fillGlide } from "./fill"

const root = document.documentElement
const fill = () => root.style.setProperty("--primary-fill", "linear-gradient(red, blue)")
const move = (x: number, y: number) => window.dispatchEvent(new MouseEvent("pointermove", { clientX: x, clientY: y }))
const run = (frames: ReturnType<typeof fakeFrames>, ms: number) => {
  for (let t = 0; t <= ms; t += 16) frames.flush(t)
}
afterEach(() => {
  mockMedia([])
  root.removeAttribute("style")
})

describe("fillGlide", () => {
  it("glides to the pointer, rests there and sleeps", () => {
    mockMedia(["pointer: fine"])
    fill()
    const frames = fakeFrames()
    const on = createClock(frames)
    const stop = fillGlide({ on })
    move(window.innerWidth, 0)
    frames.flush(0)
    frames.flush(16)
    expect(Number(root.style.getPropertyValue("--fill-x"))).toBeLessThan(0.05)
    run(frames, 3000)
    expect(root.style.getPropertyValue("--fill-x")).toBe("1.000")
    expect(root.style.getPropertyValue("--fill-y")).toBe("-1.000")
    expect(on.size).toBe(0)
    stop()
    expect(root.style.getPropertyValue("--fill-x")).toBe("")
  })
  it("is one light however many ask, until the last lets go", () => {
    mockMedia(["pointer: fine"])
    fill()
    const on = createClock(fakeFrames())
    const [a, b] = [fillGlide({ on }), fillGlide({ on })]
    move(10, 10)
    expect(on.size).toBe(1)
    a()
    a()
    expect(on.size).toBe(1)
    b()
    expect(on.size).toBe(0)
  })
  it("stays still without a gradient, on touch and under reduced motion", () => {
    const on = createClock(fakeFrames())
    const stop = fillGlide({ on })
    mockMedia(["pointer: fine"])
    move(10, 10)
    fill()
    mockMedia([])
    move(20, 10)
    mockMedia(["pointer: fine", REDUCED])
    move(30, 10)
    expect(on.size).toBe(0)
    stop()
  })
})
