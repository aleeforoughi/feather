// A live node board: pages of grouped cards that an agent fills in while the person watches, as a person would (a card
// appears, its title types, its pictures land, each field types out, a list grows one entry at a time). The board's data
// is the host's; the agent's writes stream in as events; playback walks the shown board toward the target one human-sized
// step at a time, so nothing ever pops in and nothing runs ahead of real, stored progress. Pure.

/** Where a step of an item's own making stands. */
export type StepState = "done" | "active" | "pending" | "blocked" | "skip"

export type BoardMedia = {
  id: string
  kind: "image" | "video" | "audio"
  url?: string
  thumb?: string
  label?: string
  /** While it is being made: its real percentage when the maker reports one. */
  making?: { progress?: number; started?: number; estimate?: number }
}

/** A text field of a card; a list field grows one entry at a time. */
export type BoardField = { key: string; label: string; value?: string | string[] }

export type BoardNode = {
  id: string
  page: string
  /** The group (a titled section) it sits in on its page. */
  group?: string
  /** The host's own kind ("person", "place"…): picks its icon and its port colour. */
  kind: string
  title?: string
  fields: BoardField[]
  media?: BoardMedia[]
  /** Its own making, step by step. */
  steps?: { key: string; label: string; state: StepState }[]
  /** Other nodes it uses: drawn as curves from their output port to its input port. */
  links?: string[]
}

export type BoardData = { pages: { id: string; label: string }[]; groups?: { id: string; page: string; label: string }[]; nodes: BoardNode[] }

/** One write as the agent streamed it. "look" moves the cursor and caption only: it never changes the board. */
export type BoardWrite = {
  node: string
  op: "add" | "update" | "remove" | "look"
  page?: string
  group?: string
  kind?: string
  title?: string
  /** Text fields by key (a list as an array). */
  fields?: Record<string, string | string[]>
  media?: BoardMedia[]
  steps?: BoardNode["steps"]
  links?: string[]
  /** What it is doing, for a look ("Finding a photo"). */
  doing?: string
}

const emptyNode = (w: BoardWrite, fallbackPage: string): BoardNode => ({ id: w.node, page: w.page ?? fallbackPage, kind: w.kind ?? "item", fields: [], ...(w.group ? { group: w.group } : {}) })

function patchNode(n: BoardNode, w: BoardWrite): BoardNode {
  const fields = [...n.fields]
  for (const [key, value] of Object.entries(w.fields ?? {})) {
    const i = fields.findIndex((f) => f.key === key)
    if (i >= 0) fields[i] = { ...fields[i]!, value }
    else fields.push({ key, label: key.replace(/_/g, " "), value })
  }
  return {
    ...n,
    fields,
    ...(w.title !== undefined ? { title: w.title } : {}),
    ...(w.kind ? { kind: w.kind } : {}),
    ...(w.group ? { group: w.group } : {}),
    ...(w.media ? { media: w.media } : {}),
    ...(w.steps ? { steps: w.steps } : {}),
    ...(w.links ? { links: w.links } : {}),
  }
}

/** The board with the writes applied, in order. A write that the board already holds changes nothing. */
export function applyWrites(b: BoardData, writes: readonly BoardWrite[]): BoardData {
  let nodes = b.nodes
  const first = b.pages[0]?.id ?? "board"
  for (const w of writes) {
    if (w.op === "look") continue
    if (w.op === "remove") {
      nodes = nodes.filter((n) => n.id !== w.node)
      continue
    }
    const i = nodes.findIndex((n) => n.id === w.node)
    nodes = i >= 0 ? nodes.map((n, j) => (j === i ? patchNode(n, w) : n)) : [...nodes, patchNode(emptyNode(w, first), w)]
  }
  return nodes === b.nodes ? b : { ...b, nodes }
}

export type LiveNow = { node: string; page?: string; fields: string[]; caption: string; seq: number }

/** The newest write: where the cursor is, which fields type, and the caption. */
export function liveNow(
  writes: readonly BoardWrite[],
  words: { writing: (what: string, fields: string[]) => string; adding: (what: string) => string; removing: (what: string) => string; looking: string },
): LiveNow | null {
  const w = writes.at(-1)
  if (!w) return null
  if (w.op === "look") return { node: w.node, ...(w.page ? { page: w.page } : {}), fields: [], seq: writes.length, caption: w.doing || words.looking }
  const fields = Object.keys(w.fields ?? {}).map((k) => k.replace(/_/g, " "))
  const what = w.title || w.node
  const caption = w.op === "remove" ? words.removing(what) : w.op === "add" && !fields.length ? words.adding(what) : words.writing(what, fields)
  return { node: w.node, ...(w.page ? { page: w.page } : {}), fields, seq: writes.length, caption }
}

/** How many writes landed on each page: the page tabs' live counts. */
export function writesByPage(writes: readonly BoardWrite[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const w of writes) if (w.op !== "look" && w.page) out[w.page] = (out[w.page] ?? 0) + 1
  return out
}

// ── playback ────────────────────────────────────────────────────────────────────────────────────

export type PlayStep = {
  node: string
  page: string
  /** The field it types (the cursor lands on it), and for a list the entry's index. */
  field?: string
  index?: number
  /** add: an empty card appears; title / text: one value types out; set: pictures, steps and links land; remove: a card goes. */
  kind: "add" | "title" | "text" | "set" | "remove"
  /** What types, for its timing. */
  text?: string
  apply: (b: BoardData) => BoardData
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
const setNode = (id: string, f: (n: BoardNode) => BoardNode) => (b: BoardData): BoardData => ({ ...b, nodes: b.nodes.map((n) => (n.id === id ? f(n) : n)) })
const setField = (n: BoardNode, key: string, label: string, value: string | string[]): BoardNode => {
  const i = n.fields.findIndex((f) => f.key === key)
  return { ...n, fields: i >= 0 ? n.fields.map((f, j) => (j === i ? { ...f, value } : f)) : [...n.fields, { key, label, value }] }
}

/** The next step one card still needs, in a person's order: its title, then its pictures and steps, then each field, a list one entry at a time. */
function nodeStep(have: BoardNode, want: BoardNode): PlayStep | null {
  const node = want.id
  const page = want.page
  if (want.title !== undefined && have.title !== want.title) return { node, page, kind: "title", text: want.title, apply: setNode(node, (n) => ({ ...n, title: want.title })) }
  if (!same(have.media, want.media) || !same(have.steps, want.steps) || !same(have.links, want.links) || have.group !== want.group || have.kind !== want.kind) {
    return { node, page, kind: "set", apply: setNode(node, (n) => ({ ...n, kind: want.kind, group: want.group, media: want.media, steps: want.steps, links: want.links })) }
  }
  for (const f of want.fields) {
    const h = have.fields.find((x) => x.key === f.key)
    if (same(h?.value, f.value)) continue
    if (Array.isArray(f.value)) {
      const hv = Array.isArray(h?.value) ? h.value : []
      if (hv.length < f.value.length && hv.every((x, i) => x === f.value![i])) {
        const index = hv.length
        const entry = f.value[index]!
        return { node, page, field: f.key, index, kind: "text", text: entry, apply: setNode(node, (n) => setField(n, f.key, f.label, [...(Array.isArray(n.fields.find((x) => x.key === f.key)?.value) ? (n.fields.find((x) => x.key === f.key)!.value as string[]) : []), entry])) }
      }
    }
    return { node, page, field: f.key, kind: "text", text: Array.isArray(f.value) ? f.value.join(" · ") : (f.value ?? ""), apply: setNode(node, (n) => setField(n, f.key, f.label, f.value ?? "")) }
  }
  // A field the target no longer has.
  if (have.fields.length !== want.fields.length) return { node, page, kind: "set", apply: setNode(node, (n) => ({ ...n, fields: n.fields.filter((x) => want.fields.some((f) => f.key === x.key)) })) }
  return null
}

/** Every card with work left, each with its next step, in board order. */
function pending(shown: BoardData, target: BoardData): PlayStep[] {
  const out: PlayStep[] = []
  const ids = new Set(target.nodes.map((n) => n.id))
  for (const n of shown.nodes) if (!ids.has(n.id)) out.push({ node: n.id, page: n.page, kind: "remove", apply: (b) => ({ ...b, nodes: b.nodes.filter((x) => x.id !== n.id) }) })
  target.nodes.forEach((want, i) => {
    const have = shown.nodes.find((n) => n.id === want.id)
    if (!have) {
      const blank: BoardNode = { id: want.id, page: want.page, kind: want.kind, fields: [], ...(want.group ? { group: want.group } : {}) }
      out.push({ node: want.id, page: want.page, kind: "add", apply: (b) => { const nodes = [...b.nodes]; nodes.splice(Math.min(i, nodes.length), 0, blank); return { ...b, nodes } } })
      return
    }
    const s = nodeStep(have, want)
    if (s) out.push(s)
  })
  return out
}

/** The next step from `shown` toward `target`: the card the cursor is on is finished first. Null when they match. */
export function nextPlayStep(shown: BoardData, target: BoardData, on?: string | null): PlayStep | null {
  const all = pending(shown, target)
  return all.find((s) => s.node === on) ?? all[0] ?? null
}

/** How many steps are left (to speed up when far behind), counting at most `cap`. */
export function playStepsLeft(shown: BoardData, target: BoardData, cap = 80): number {
  let b = shown
  let on: string | null = null
  let n = 0
  while (n < cap) {
    const s = nextPlayStep(b, target, on)
    if (!s) break
    b = s.apply(b)
    on = s.node
    n++
  }
  return n
}

/**
 * A person's timing for a step, at `pace` (1 normal; larger is faster when far behind): the cursor's travel (longer to another card),
 * a settle, the typing (at `cps`, at most `maxTypeMs`), and a breath after. `unit` is the theme's base duration in ms (180 when calm),
 * so the whole rhythm follows the brand's pace; `jitter` (0 to 1) makes it human, 0.5 when not given.
 */
export function playTiming(s: PlayStep, moved: boolean, { pace = 1, unit = 180, cps = 38, maxTypeMs = 2600, jitter = 0.5 }: { pace?: number; unit?: number; cps?: number; maxTypeMs?: number; jitter?: number } = {}): { travel: number; settle: number; type: number; after: number } {
  const j = (a: number, b: number) => (a + jitter * (b - a)) * unit
  const type = (s.kind === "text" || s.kind === "title") && s.text ? Math.min(maxTypeMs, Math.max(unit * 1.5, (s.text.length * 1000) / cps)) : 0
  const after = s.kind === "add" ? j(2.1, 3.1) : s.kind === "set" ? j(2.3, 3.6) : s.kind === "remove" ? j(1.7, 2.5) : j(1.2, 2.3)
  return { travel: (moved ? j(3.4, 5) : j(1, 1.8)) / pace, settle: j(0.7, 1.4) / pace, type: type / pace, after: after / pace }
}

/** A stable tone (1 to `count`) for an id: every place the item shows (its card, its ports, its curves, its chips) shares it. */
export function idTone(id: string, count = 6): number {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return (h % count) + 1
}
