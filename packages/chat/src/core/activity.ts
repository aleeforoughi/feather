// What the agent did, as cards a person can read. Each step the host reports has a kind, a plain title and an optional
// detail. Failed steps are dropped together with the step they end (its retry shows instead); a repeat of the same step
// shows once; consecutive steps of one kind fold into one card. Pure.

export type TurnStep = {
  /** What kind of step this is ("search", "read", "write"…): the host's own vocabulary, which picks the card's icon. */
  kind: string
  /** A plain title, in the person's words ("Read the brief"). */
  title: string
  /** What it touched, in plain words ("site · page about"). */
  detail?: string
  /** A stable key for retries: a failed step removes the last kept step with the same key. */
  key?: string
  failed?: boolean
  /** Lines added and removed, for a write. */
  added?: number
  removed?: number
}

export type ActivityCard = { kind: string; title: string; lines: string[]; count: number; added?: number; removed?: number }

export type ActivityOptions = {
  /** Kinds whose repeats are each shown (writes: each one is real work). Default: none. */
  repeatable?: readonly string[]
  /** The title of a folded run of `count` steps of one kind. Default: the first step's title and the count. */
  plural?: (kind: string, count: number, first: string) => string
}

/** The steps as cards, in order. */
export function activityCards(steps: readonly TurnStep[], options: ActivityOptions = {}): ActivityCard[] {
  const kept: TurnStep[] = []
  for (const s of steps) {
    if (s.failed) {
      const i = kept.findLastIndex((k) => (k.key ?? k.title) === (s.key ?? s.title))
      if (i >= 0) kept.splice(i, 1)
      continue
    }
    kept.push(s)
  }
  const repeatable = new Set(options.repeatable ?? [])
  const seen = new Set<string>()
  const unique: TurnStep[] = []
  for (const s of kept) {
    const id = `${s.kind}|${s.title}|${s.detail ?? ""}`
    if (!repeatable.has(s.kind) && seen.has(id)) continue
    seen.add(id)
    unique.push(s)
  }
  const cards: ActivityCard[] = []
  const firstTitle = new Map<ActivityCard, string>()
  for (const s of unique) {
    const last = cards.at(-1)
    const line = s.detail ? `${s.title} · ${s.detail}` : s.title
    if (last && last.kind === s.kind) {
      last.count++
      last.lines.push(line)
      if (s.added) last.added = (last.added ?? 0) + s.added
      if (s.removed) last.removed = (last.removed ?? 0) + s.removed
      continue
    }
    const card: ActivityCard = { kind: s.kind, title: s.title, lines: [line], count: 1, ...(s.added ? { added: s.added } : {}), ...(s.removed ? { removed: s.removed } : {}) }
    firstTitle.set(card, s.title)
    cards.push(card)
  }
  const plural = options.plural ?? ((_kind: string, count: number, first: string) => `${first} · ${count}`)
  return cards.map((c) => {
    if (c.count === 1) {
      const detail = c.lines[0]?.includes(" · ") ? c.lines[0].split(" · ").slice(1).join(" · ") : ""
      return { ...c, lines: detail ? [detail] : [] }
    }
    return { ...c, title: plural(c.kind, c.count, firstTitle.get(c) ?? c.title) }
  })
}
