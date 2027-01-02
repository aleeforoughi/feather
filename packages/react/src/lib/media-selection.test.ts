import { describe, expect, it } from "vitest"
import { dragMedia, moveMediaEdge } from "./media-selection"

describe("Media selection", () => {
  const bounds = { duration: 120, minimum: 8, maximum: 90 }
  const r = { start: 10, end: 40 }
  it("keeps both ends within the allowed range", () => {
    expect(moveMediaEdge(r, "start", 37, bounds)).toEqual({
      start: 32,
      end: 40,
    })
    expect(moveMediaEdge(r, "end", 200, bounds)).toEqual({
      start: 10,
      end: 100,
    })
  })
  it("moves without losing length at the edges", () => {
    expect(moveMediaEdge(r, "move", 95, bounds)).toEqual({
      start: 90,
      end: 120,
    })
    expect(moveMediaEdge(r, "move", -1, bounds)).toEqual({ start: 0, end: 30 })
  })
  it("draws either way with a minimum length", () => {
    expect(dragMedia(r, "draw", 45, 30, bounds)).toEqual({ start: 30, end: 45 })
    expect(dragMedia(r, "draw", 119, 120, bounds)).toEqual({
      start: 112,
      end: 120,
    })
  })
  it("supports frame steps for video", () => {
    expect(
      dragMedia(r, "end", 40, 40.04, { ...bounds, step: 1 / 24 }).end
    ).toBeCloseTo(40 + 1 / 24)
  })
})
