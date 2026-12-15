// The chat's React hooks: time that keeps moving, typing at a pace, a turn folded from its events, the live view's fold,
// the viewport, and the theme's motion. Every timer stops when its part unmounts; reduced motion is honoured throughout.
import * as React from "react"
import { useThemeMotion, type MotionRole } from "@aleeforoughi/feather-react"
import { foldStep, initialFold, type FoldState } from "./core/fold"
import { applyTurnEvent, emptyTurn, type TurnEvent, type TurnState, type TurnVoice } from "./core/turn"
import { useChat } from "./context"

/** The current time (epoch ms), refreshed every `ms` while `on`. */
export function useNow(ms = 1000, on = true): number {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    if (!on) return
    const id = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [ms, on])
  return now
}

/** Seconds since `key` last changed (a new line, a new step): restarts with each new key. */
export function useElapsed(key: unknown, ms = 1000): number {
  const now = useNow(ms)
  const [mark, setMark] = React.useState({ key, at: now })
  if (mark.key !== key) setMark({ key, at: now })
  return Math.max(0, (now - (mark.key === key ? mark.at : now)) / 1000)
}

/**
 * The theme's motion for a role, from Feather for React (reduced when the system or the plan asks). The system's request is
 * also followed live, so turning reduced motion on stops typing, playback and gliding at once, not on the next load.
 */
export function useMotion(role?: MotionRole): { duration: number; ease: ReturnType<typeof useThemeMotion>["ease"]; reduced: boolean } {
  const m = useThemeMotion(role)
  const now = useMedia("(prefers-reduced-motion: reduce)")
  return now && !m.reduced ? { ...m, duration: 0, reduced: true } : m
}

/**
 * How many characters of `text` show, typing at `cps` characters a second (or, with `maxMs`, the whole text over at most that
 * long). Whole at once when `animate` is false or motion is reduced. A new text starts again from the beginning.
 */
export function useTyped(text: string, { animate = true, cps = 40, maxMs }: { animate?: boolean; cps?: number; maxMs?: number } = {}): number {
  const { reduced } = useMotion()
  const still = !animate || reduced
  const [state, setState] = React.useState({ text, n: still ? text.length : 0 })
  if (state.text !== text) setState({ text, n: still ? text.length : 0 })
  const n = still ? text.length : state.text === text ? state.n : 0
  React.useEffect(() => {
    if (still || n >= text.length) return
    const perChar = maxMs ? Math.min(1000 / cps, maxMs / Math.max(1, text.length)) : 1000 / cps
    const tick = Math.max(16, perChar)
    const step = Math.max(1, Math.round(tick / perChar))
    const id = window.setTimeout(() => setState((s) => (s.text === text ? { text, n: Math.min(text.length, s.n + step) } : s)), tick)
    return () => window.clearTimeout(id)
  }, [n, text, still, cps, maxMs])
  return n
}

/** A turn folded from its events as they arrive; the words the reducer writes come from the provider unless given. */
export function useTurn(events: readonly TurnEvent[], voice?: TurnVoice): TurnState {
  const { words } = useChat()
  return React.useMemo(() => {
    const v: TurnVoice = { calm: words.working, failed: words.stop.failed, ...voice }
    return events.reduce((t, e) => applyTurnEvent(t, e, v), emptyTurn())
  }, [events, voice, words])
}

/**
 * Whether a live view is open or folded: it opens on movement (`movement` grows), folds after the idle time with nothing moving,
 * holds while `held`, and `open()` opens it by hand. Without a `movement` count it is always open.
 */
export function useLiveFold(movement: number | undefined, held = false): { open: boolean; openNow: () => void } {
  const { timing } = useChat()
  const idle = timing.foldIdleMs
  const timed = movement !== undefined
  const now = useNow(1000, timed)
  const [s, setS] = React.useState<FoldState>(() => foldStep(initialFold(), { type: "hold", on: held }, idle))
  const [seen, setSeen] = React.useState({ movement, held })
  if (seen.movement !== movement || seen.held !== held) {
    setSeen({ movement, held })
    setS((x) => {
      let y = x
      if (movement && movement !== seen.movement) y = foldStep(y, { type: "activity", at: now }, idle)
      if (held !== seen.held) y = foldStep(y, { type: "hold", on: held }, idle)
      return y
    })
  }
  // The clock folds it: derived on each tick, never stored, so a new movement or a hand opens it again at once.
  const state = timed ? foldStep(s, { type: "tick", at: now }, idle) : s
  const openNow = React.useCallback(() => setS((x) => foldStep(x, { type: "open", at: Date.now() }, idle)), [idle])
  return { open: !timed || state.open, openNow }
}

/** Whether a media query matches (false on the server and in the first render). */
export function useMedia(query: string): boolean {
  const subscribe = React.useCallback(
    (change: () => void) => {
      const m = window.matchMedia(query)
      m.addEventListener("change", change)
      return () => m.removeEventListener("change", change)
    },
    [query]
  )
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

/** The size of an element, observed. */
export function useSize<T extends HTMLElement>(ref: React.RefObject<T | null>): { w: number; h: number } {
  const [size, setSize] = React.useState({ w: 0, h: 0 })
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}
