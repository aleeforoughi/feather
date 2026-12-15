// Every word the chat shows, in one object a host replaces in part (a language, a product's voice). The defaults are plain
// English for a novice: no ids, no file names, no model names. Nothing here names a product.

export interface ChatWords {
  /** The agent's name on its cursor tag and in "Needs your answer" lines. */
  agent: string
  needsYou: string
  working: string
  details: string
  showAll: string
  hide: string
  more: (n: number) => string
  justDid: (line: string) => string
  stillOn: (clock: string) => string
  turnDone: string
  steps: (n: number) => string
  why: string
  /** The live view. */
  live: { fullscreen: string; closeFullscreen: string; openFullscreen: string; paused: string; follow: string; fit: string; zoomIn: string; zoomOut: string; zoom: (pct: number) => string }
  /** Waiting honestly. */
  wait: { left: (seconds: number) => string; longer: string; ready: string; making: (kind: "image" | "video", n: number) => string; made: (kind: "image" | "video", n: number) => string }
  /** Widget cards. */
  question: { title: string; recommended: string; decide: string; answered: (label: string) => string; answer: string }
  approval: { title: string; version: (v: string) => string; affects: string; exact: string; approve: string; changes: string; approved: (v: string) => string; changesAsked: string; superseded: (by: string) => string; supersededTag: string }
  stop: { title: string; carryOn: string; failed: string; tryAgain: string }
  next: { step: (n: number, of: number) => string; title: string; skip: string; suggest: string; save: string; saving: string; addPhoto: string; drop: string; approve: string; later: string; saved: (n: number) => string }
  own: { placeholder: string; send: string }
  /** Messages. */
  message: { copy: string; copied: string; rerun: string; you: string; reactions: string; from: (emoji: string, who: string) => string; and: string }
  composer: { label: string; placeholder: string; send: string; stop: string; attach: string; remove: (name: string) => string; count: (n: number, max: number) => string; reading: string }
  empty: { title: string; subtitle: string; starters: string }
  suggest: { label: string }
  board: { pages: string; writing: (what: string, fields: string[]) => string; adding: (what: string) => string; removing: (what: string) => string; looking: string; empty: string; notYet: string; states: Record<"done" | "active" | "pending" | "blocked" | "skip", string> }
  check: { found: (n: number) => string; holds: string; scanning: string; fixing: string; issue: (n: number, label: string) => string }
  rail: { label: string; newChat: string; open: string; close: string }
  /** Relative time ("6 min ago"). */
  ago: (seconds: number) => string
}

export const defaultWords: ChatWords = {
  agent: "Agent",
  needsYou: "Needs your answer",
  working: "Working",
  details: "Details",
  showAll: "Show all",
  hide: "Hide",
  more: (n) => `${n} more`,
  justDid: (line) => `Just did: ${line}`,
  stillOn: (clock) => `Still on it · ${clock}`,
  turnDone: "What I did",
  steps: (n) => (n === 1 ? "1 step" : `${n} steps`),
  why: "Working in this order keeps each step built on a checked one.",
  live: {
    fullscreen: "Full screen",
    closeFullscreen: "Close full screen",
    openFullscreen: "Open full screen",
    paused: "The live view is paused until something moves.",
    follow: "Follow",
    fit: "Fit",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    zoom: (pct) => `${pct}%`,
  },
  wait: {
    left: (s) => (s >= 90 ? `about ${Math.round(s / 60)} min left` : `about ${Math.max(1, Math.round(s))} s left`),
    longer: "taking a little longer than usual",
    ready: "Ready! Continue?",
    making: (kind, n) => (kind === "video" ? (n > 1 ? `Making ${n} videos` : "Making the video") : n > 1 ? `Making ${n} pictures` : "Making the picture"),
    made: (kind, n) => (kind === "video" ? (n > 1 ? `${n} videos made` : "The video is made") : n > 1 ? `${n} pictures made` : "The picture is made"),
  },
  question: { title: "A question for you", recommended: "Recommended", decide: "Or you decide", answered: (l) => `Answered: ${l}`, answer: "Answer" },
  approval: {
    title: "Ready for your approval",
    version: (v) => v,
    affects: "Approving this makes final",
    exact: "Only this exact version is approved, never a newer one.",
    approve: "Approve",
    changes: "Ask for changes",
    approved: (v) => `Approved ${v}`,
    changesAsked: "Changes asked for",
    superseded: (by) => `Replaced by ${by}`,
    supersededTag: "Replaced",
  },
  stop: { title: "Stopped", carryOn: "Carry on", failed: "I couldn't finish that one.", tryAgain: "Try again" },
  next: {
    step: (n, of) => `Step ${n} of ${of}`,
    title: "Next step",
    skip: "Skip for now",
    suggest: "Suggest it for me",
    save: "Save and next",
    saving: "Saving…",
    addPhoto: "Add a photo",
    drop: "Click or drop it here",
    approve: "Approve",
    later: "Later",
    saved: (n) => (n === 1 ? "1 saved." : `${n} saved.`),
  },
  own: { placeholder: "Or type your own answer", send: "Send" },
  message: { copy: "Copy", copied: "Copied", rerun: "Send again", you: "you", reactions: "Reactions", from: (e, who) => `${e} from ${who}`, and: " and " },
  composer: {
    label: "Message",
    placeholder: "Describe what you want",
    send: "Send",
    stop: "Stop",
    attach: "Attach",
    remove: (name) => `Remove ${name}`,
    count: (n, max) => `${n} of ${max} files`,
    reading: "Reading the files…",
  },
  empty: { title: "What shall we make?", subtitle: "Say it in your own words. I'll ask only for what I can't do myself.", starters: "Ideas to start" },
  suggest: { label: "Next steps" },
  board: {
    pages: "Pages",
    writing: (what, fields) => `Writing ${what}${fields.length ? ` · ${fields.slice(0, 3).join(", ")}` : ""}`,
    adding: (what) => `Adding ${what}`,
    removing: (what) => `Removing ${what}`,
    looking: "Looking",
    empty: "Nothing here yet.",
    notYet: "Not written yet",
    states: { done: "Done", active: "Now", pending: "Waiting", blocked: "Blocked", skip: "Not needed" },
  },
  check: { found: (n) => (n === 1 ? "1 thing to fix" : `${n} things to fix`), holds: "Holds", scanning: "Checking", fixing: "Fixing", issue: (n, l) => `Issue ${n}: ${l}` },
  rail: { label: "Conversations", newChat: "New", open: "Open the list", close: "Close the list" },
  ago: (s) => (s < 45 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`),
}

/** The defaults with a host's words laid over them, one level deep (a group is merged, not replaced). */
export function mergeWords(over?: DeepPartial<ChatWords>): ChatWords {
  if (!over) return defaultWords
  const out: Record<string, unknown> = { ...defaultWords }
  for (const [key, value] of Object.entries(over)) {
    const base = (defaultWords as unknown as Record<string, unknown>)[key]
    out[key] = value && typeof value === "object" && !Array.isArray(value) && base && typeof base === "object" ? { ...base, ...value } : value
  }
  return out as unknown as ChatWords
}

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends (...args: never[]) => unknown ? T[K] : T[K] extends object ? Partial<T[K]> : T[K] }
