// How the chat paces itself: the behaviour thresholds, in one object a host may tune (never per component). The values
// are measured defaults, not promises; motion durations are never here (they come from the theme's motion roles).

export interface ChatTiming {
  /** A caption types at this many characters a second (reading pace). */
  captionCps: number
  /** A reply types out over at most this many milliseconds. */
  replyMaxMs: number
  /** After this many seconds on one caption line, a quiet "still on it" clock shows. */
  stillAfterS: number
  /** Each live line under the stage stays this long before the next one types in. */
  liveLineMs: number
  /** The live view folds after this long with nothing moving. */
  foldIdleMs: number
  /** A long step opens the waiting card only after this many seconds… */
  waitShowAfterS: number
  /** …and only when it is expected to take at least this long. */
  waitMinEstimateS: number
  /** A reply's message actions stay this long on "Copied". */
  copiedMs: number
  /** Typing speed of a field on the live board, in characters a second. */
  boardCps: number
  /** The longest a single field types on the live board. */
  boardTypeMaxMs: number
}

export const defaultTiming: ChatTiming = {
  captionCps: 40,
  replyMaxMs: 1200,
  stillAfterS: 20,
  liveLineMs: 3400,
  foldIdleMs: 12000,
  waitShowAfterS: 15,
  waitMinEstimateS: 45,
  copiedMs: 2000,
  boardCps: 38,
  boardTypeMaxMs: 2600,
}

export const mergeTiming = (over?: Partial<ChatTiming>): ChatTiming => (over ? { ...defaultTiming, ...over } : defaultTiming)
