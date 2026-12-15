// Honest waiting. A percentage comes from a measured estimate and never claims done: up to 97% of the estimate it follows
// the time; past it, it creeps toward the end without reaching it, so the number never stalls and never lies. Pure.

/** How much of a step is done (0 to 1) from its elapsed time and measured estimate, in seconds. */
export function share(elapsed: number, estimate: number): number {
  if (estimate <= 0) return 1
  const r = Math.max(0, elapsed) / estimate
  return r <= 0.97 ? r : 0.97 + 0.0299 * (1 - Math.exp(-(r - 0.97) * 2))
}

/** A share as a percentage with two decimals, held between 0.01 and 99.99 while work goes on. */
export const percent = (f: number): number => Math.min(99.99, Math.max(0.01, Math.floor(f * 10000) / 100))

/** How a percentage reads: always two decimals, so it is seen moving. */
export const percentText = (p: number): string => `${p.toFixed(2)}%`

/** One long step: its percentage, and the seconds left (null once it runs past its estimate). */
export function waitProgress(elapsed: number, estimate: number): { percent: number; left: number | null } {
  const e = Math.max(10, estimate)
  return { percent: percent(share(elapsed, e)), left: elapsed < e ? Math.ceil(e - elapsed) : null }
}

/** Whether a long step opens the waiting card: it has run long enough and is expected to take a while. */
export const shouldShowWait = (elapsed: number, estimate: number, afterS = 15, minEstimateS = 45): boolean => elapsed >= afterS && estimate >= minEstimateS

/** A measured timeline: phases with estimates (seconds), when it started and when each phase began (epoch seconds). */
export type Eta = { started: number; phases: { id: string; label: string; estimate: number }[]; at: Record<string, number> }

/**
 * The whole timeline's progress at `now` (epoch seconds): finished phases count in full, the current one by its share; time left
 * is the rest of the current phase plus the phases after it, or null once the current phase runs past its estimate.
 */
export function jobProgress(eta: Eta, now: number): { percent: number; left: number | null; phase: string; label: string } {
  const total = eta.phases.reduce((t, p) => t + p.estimate, 0) || 1
  let cur = 0
  eta.phases.forEach((p, i) => {
    if (eta.at[p.id] !== undefined) cur = i
  })
  const ph = eta.phases[cur] ?? { id: "", label: "", estimate: 0 }
  const since = now - (eta.at[ph.id] ?? eta.started)
  const before = eta.phases.slice(0, cur).reduce((t, p) => t + p.estimate, 0)
  const after = eta.phases.slice(cur + 1).reduce((t, p) => t + p.estimate, 0)
  const f = (before + share(since, ph.estimate) * ph.estimate) / total
  return { percent: percent(f), left: since <= ph.estimate ? Math.ceil(ph.estimate - since + after) : null, phase: ph.id, label: ph.label }
}

/** One picture or film being made, as the host reports it. */
export type MediaJob = { id: string; kind: "image" | "video"; state: "queued" | "making" | "done" | "failed"; /** 0 to 100, as the maker reports it. */ progress?: number; url?: string; label?: string }

/**
 * A batch's own progress: every item of the batch counted (done = 100), failures left out. Null when nothing is being made, so the
 * waiting card shows only while pictures or films are actually generating.
 */
export function batchProgress(media: Record<string, MediaJob> | readonly MediaJob[] | undefined): { percent: number; kind: "image" | "video"; count: number } | null {
  const all = (Array.isArray(media) ? media : Object.values(media ?? {})).filter((m) => m.state !== "failed")
  if (!all.some((m) => m.state === "queued" || m.state === "making")) return null
  const f = all.reduce((t, m) => t + (m.state === "done" ? 1 : Math.min(1, Math.max(0, (m.progress ?? 0) / 100))), 0) / all.length
  return { percent: percent(f), kind: all.some((m) => m.kind === "video") ? "video" : "image", count: all.length }
}

/** "1:05": a quiet running clock for a long step. */
export const clockText = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`
