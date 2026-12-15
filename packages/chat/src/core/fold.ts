// When a live view is open or folded. Pure, time in and state out: closed until the first visible movement; folded after
// `idleMs` with nothing moving; open again on the next movement. Once open it stays at least `idleMs`, so short bursts never
// make it flap. Opened by hand it holds until something new has moved and then gone quiet; full screen always holds.

export type FoldState = {
  open: boolean
  /** It has opened at least once. */
  ever: boolean
  lastActivity: number | null
  openedAt: number | null
  /** Opened by hand at this time: no folding until movement after it, then quiet. */
  manualAt: number | null
  /** Full screen (or another view of the same work) is open: never fold. */
  held: boolean
}

export type FoldEvent = { type: "activity"; at: number } | { type: "tick"; at: number; moving?: boolean } | { type: "open"; at: number } | { type: "hold"; on: boolean }

export const initialFold = (): FoldState => ({ open: false, ever: false, lastActivity: null, openedAt: null, manualAt: null, held: false })

export function foldStep(s: FoldState, e: FoldEvent, idleMs = 12000): FoldState {
  switch (e.type) {
    case "activity":
      return s.open ? { ...s, lastActivity: e.at } : { ...s, open: true, ever: true, lastActivity: e.at, openedAt: e.at, manualAt: null }
    case "open":
      return { ...s, open: true, ever: true, openedAt: s.open ? s.openedAt : e.at, manualAt: e.at }
    case "hold":
      return s.held === e.on ? s : { ...s, held: e.on }
    case "tick": {
      if (e.moving && s.ever) return foldStep(s, { type: "activity", at: e.at }, idleMs)
      if (!s.open || s.held || s.lastActivity === null) return s
      if (s.manualAt !== null && s.lastActivity <= s.manualAt) return s
      const quiet = e.at - s.lastActivity
      const shown = e.at - (s.openedAt ?? e.at)
      return quiet >= idleMs && shown >= idleMs ? { ...s, open: false, manualAt: null } : s
    }
  }
}
