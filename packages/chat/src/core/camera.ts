// The camera of a live surface (an artboard workspace or a node board): a view {x, y, k} that maps content pixels to
// screen pixels (screen = content · k + offset). Fit, focus, zoom about a point, pinch, and the agent cursor's path. Pure.

export type View = { x: number; y: number; k: number }
export type Point = { x: number; y: number }
export type Rect = { x: number; y: number; w: number; h: number }

export const clampZoom = (k: number, min: number, max: number): number => Math.max(min, Math.min(max, k))

/** The smallest rect holding every rect. */
export function bounds(rects: readonly Rect[]): Rect | null {
  if (!rects.length) return null
  const x = Math.min(...rects.map((r) => r.x))
  const y = Math.min(...rects.map((r) => r.y))
  const r = Math.max(...rects.map((b) => b.x + b.w))
  const b = Math.max(...rects.map((b) => b.y + b.h))
  return { x, y, w: r - x, h: b - y }
}

/** The view that shows `content` whole inside a `size` viewport, with `margin` screen pixels all round, centred. */
export function fitView(content: Rect, size: { w: number; h: number }, margin = 16, min = 0.05, max = 1): View {
  const w = Math.max(1, size.w - margin * 2)
  const h = Math.max(1, size.h - margin * 2)
  const k = clampZoom(Math.min(w / Math.max(1, content.w), h / Math.max(1, content.h)), min, max)
  return { k, x: (size.w - content.w * k) / 2 - content.x * k, y: (size.h - content.h * k) / 2 - content.y * k }
}

/** The view that centres `rect` at zoom `k`. */
export const focusView = (rect: Rect, size: { w: number; h: number }, k: number): View => ({ k, x: size.w / 2 - (rect.x + rect.w / 2) * k, y: size.h / 2 - (rect.y + rect.h / 2) * k })

/** Zoom by `factor` about the screen point `at`: the content under it stays under it. */
export function zoomAt(v: View, at: Point, factor: number, min: number, max: number): View {
  const k = clampZoom(v.k * factor, min, max)
  const px = (at.x - v.x) / v.k
  const py = (at.y - v.y) / v.k
  return { k, x: at.x - px * k, y: at.y - py * k }
}

/** Two-finger pinch: scales about the fingers' midpoint and moves with it. */
export function pinch(v: View, a0: Point, b0: Point, a1: Point, b1: Point, min: number, max: number): View {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y) || 1
  const k = clampZoom((v.k * d1) / d0, min, max)
  const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }
  const m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 }
  const px = (m0.x - v.x) / v.k
  const py = (m0.y - v.y) / v.k
  return { k, x: m1.x - px * k, y: m1.y - py * k }
}

/**
 * The cursor's path from `from` to `to`, as a hand moves a mouse: a slight bow to one side (`bend` ±1 alternates the side), sampled
 * at `samples` points for a keyframe animation. It never overshoots.
 */
export function cursorPath(from: Point, to: Point, bend: 1 | -1 = 1, samples = 12): Point[] {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const c = { x: from.x + dx / 2 - dy * 0.12 * bend, y: from.y + dy / 2 + dx * 0.12 * bend }
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples
    const u = 1 - t
    return { x: u * u * from.x + 2 * u * t * c.x + t * t * to.x, y: u * u * from.y + 2 * u * t * c.y + t * t * to.y }
  })
}

/**
 * How long a cursor move takes, from the theme's `page` duration (420ms when calm): one and a half of it for a short move, up to
 * two and a bit for a long one, so travel reads as a hand's and still follows the brand's pace.
 */
export const travelMs = (distance: number, pageMs: number): number => Math.round(pageMs * Math.min(2.15, 1.45 + distance / 1600))

/** A zoom as a whole percentage. */
export const zoomPercent = (k: number): number => Math.round(k * 100)
