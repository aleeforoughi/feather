// Small pure rules of the conversation: reactions, the composer's Enter key, the widget's button rows and relative time.

export type Reaction = { emoji: string; by: "person" | "agent" }

/** One chip per emoji, with who reacted. */
export function groupReactions(list?: readonly Reaction[]): { emoji: string; person: boolean; agent: boolean }[] {
  const out: { emoji: string; person: boolean; agent: boolean }[] = []
  for (const r of list ?? []) {
    let g = out.find((x) => x.emoji === r.emoji)
    if (!g) {
      g = { emoji: r.emoji, person: false, agent: false }
      out.push(g)
    }
    if (r.by === "person") g.person = true
    else g.agent = true
  }
  return out
}

/** Toggles one reaction of one side. */
export function toggleReaction(list: readonly Reaction[] | undefined, emoji: string, by: Reaction["by"]): Reaction[] {
  const all = list ?? []
  return all.some((r) => r.emoji === emoji && r.by === by) ? all.filter((r) => !(r.emoji === emoji && r.by === by)) : [...all, { emoji, by }]
}

/**
 * What Enter does in the composer: it sends; Shift+Enter starts a line; Ctrl or Cmd+Enter sends; an input method's composition
 * never sends; on a touch-only screen Enter adds a line (the keyboard's own key), and only the Send button sends.
 */
export function enterAction(e: { key: string; shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; isComposing?: boolean }, touchOnly = false): "send" | "newline" | "none" {
  if (e.key !== "Enter" || e.isComposing) return "none"
  if (e.ctrlKey || e.metaKey) return "send"
  if (e.shiftKey || e.altKey) return "newline"
  return touchOnly ? "newline" : "send"
}

/**
 * The rows of a widget's buttons: two sit side by side; three put one of them (the primary, else the first) full width on its own
 * row, never two halves with an orphan beside an empty gap; more fill pairs. Returns each button's column span (1 or 2) of a
 * two-column grid, in the order given.
 */
export function actionSpans(count: number, primary = 0): (1 | 2)[] {
  if (count <= 1) return count === 1 ? [2] : []
  const spans: (1 | 2)[] = Array.from({ length: count }, () => 1)
  if (count % 2 === 1) spans[Math.min(Math.max(0, primary), count - 1)] = 2
  return spans
}

/** Seconds since `at` (epoch ms or an ISO date) at `now` (epoch ms). */
export const secondsSince = (at: number | string, now: number): number => Math.max(0, (now - (typeof at === "number" ? at : Date.parse(at))) / 1000)
