/** Seconds, in the original media's coordinates. */
export type MediaSelection = { start: number; end: number }
export type MediaEdge = "start" | "end" | "move"
export type MediaBounds = {
  duration: number
  minimum?: number
  maximum?: number
  step?: number
}

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

export function mediaLimits(
  { start, end }: MediaSelection,
  edge: MediaEdge,
  bounds: MediaBounds
): [number, number] {
  const { duration, minimum = 0, maximum = duration } = bounds
  if (edge === "start") return [Math.max(0, end - maximum), end - minimum]
  if (edge === "end")
    return [start + minimum, Math.min(duration, start + maximum)]
  return [0, Math.max(0, duration - (end - start))]
}

export function moveMediaEdge(
  range: MediaSelection,
  edge: MediaEdge,
  value: number,
  bounds: MediaBounds
): MediaSelection {
  const next = clamp(value, ...mediaLimits(range, edge, bounds))
  if (edge === "move")
    return {
      start: next,
      end: Math.min(bounds.duration, next + (range.end - range.start)),
    }
  return { ...range, [edge]: next }
}

/** Each update is relative to the original drag, so rounding cannot accumulate across frames. */
export function dragMedia(
  range: MediaSelection,
  edge: MediaEdge | "draw",
  anchor: number,
  at: number,
  bounds: MediaBounds
) {
  const { duration, minimum = 0, maximum = duration, step = 0.1 } = bounds
  const snap = (v: number) => Math.round(v / step) * step
  if (edge !== "draw") {
    const initial = edge === "end" ? range.end : range.start
    return moveMediaEdge(range, edge, initial + snap(at - anchor), bounds)
  }
  const length = clamp(
    snap(Math.abs(at - anchor)),
    minimum,
    Math.min(maximum, duration)
  )
  const start = clamp(
    snap(anchor) - (at >= anchor ? 0 : length),
    0,
    duration - length
  )
  return { start, end: Math.min(duration, start + length) }
}
