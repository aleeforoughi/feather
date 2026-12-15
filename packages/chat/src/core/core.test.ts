import { describe, expect, it } from "vitest"
import { activityCards } from "./activity"
import { applyWrites, idTone, liveNow, nextPlayStep, playStepsLeft, playTiming, writesByPage, type BoardData } from "./board"
import { bounds, cursorPath, fitView, pinch, travelMs, zoomAt } from "./camera"
import { foldStep, initialFold } from "./fold"
import { actionSpans, enterAction, groupReactions, toggleReaction } from "./message"
import { mergeTiming, defaultTiming } from "./timing"
import { allSteps, doneStages, foldTurn, liveLines, needsPerson, splitReply } from "./turn"
import { batchProgress, clockText, jobProgress, percent, percentText, share, shouldShowWait, waitProgress } from "./wait"
import { defaultWords, mergeWords } from "./words"
import { board, boardWrites, runningEvents, turnEvents } from "../test/fixtures"

describe("turn", () => {
  it("folds a whole turn: stages in order, the result, the suggestions and the end", () => {
    const t = foldTurn(turnEvents)
    expect(t.stages.map((s) => s.stage)).toEqual(["read", "plan", "build", "review"])
    expect(t.result?.text).toMatch(/^Your landing page is ready/)
    expect(t.suggest).toHaveLength(2)
    expect(t.end).toBe("done")
    expect(t.live).toBe(true)
    expect(t.movement).toBe(2)
    expect(allSteps(t)).toHaveLength(5)
  })

  it("keeps the caption and the line before it, and never repeats the same line", () => {
    const t = foldTurn([{ type: "caption", text: "One" }, { type: "caption", text: "One" }, { type: "caption", text: "Two" }])
    expect(t.caption).toEqual({ text: "Two", seq: 2 })
    expect(t.prevCaption).toBe("One")
  })

  it("names a stage with the voice's live line", () => {
    const t = foldTurn([{ type: "stage", stage: "plan" }], { stage: (s) => (s === "plan" ? "Planning…" : undefined) })
    expect(t.caption?.text).toBe("Planning…")
  })

  it("shows a calm line for a background problem and a plain line when it fails", () => {
    const voice = { calm: "Working", failed: "I couldn't finish that one." }
    const problem = foldTurn([{ type: "error", text: "upstream 502" }], voice)
    expect(problem.caption?.text).toBe("Working")
    expect(problem.error).toBe("upstream 502")
    expect(foldTurn([{ type: "end", status: "failed" }], voice).caption?.text).toBe("I couldn't finish that one.")
  })

  it("keeps at most three choices and drops empty ones", () => {
    const t = foldTurn([{ type: "question", question: "Q?", choices: [{ label: "A", send: "a" }, { label: "", send: "x" }, { label: "B", send: "b" }, { label: "C", send: "c" }, { label: "D", send: "d" }] }])
    expect(t.question?.choices.map((c) => c.send)).toEqual(["a", "b", "c"])
    expect(needsPerson(t)).toBe(true)
  })

  it("lists only finished stages while running, and every stage once done", () => {
    const t = foldTurn(runningEvents)
    expect(doneStages(t, true).map((s) => s.stage)).toEqual(["read", "plan"])
    expect(doneStages(t, false).map((s) => s.stage)).toEqual(["read", "plan", "build"])
  })

  it("cycles the stage's story lines, else the first sentence said", () => {
    expect(liveLines(foldTurn(turnEvents.slice(0, 6)))).toEqual(["A calm landing page with one clear call to action.", "Warm colours from the logo."])
    expect(liveLines(foldTurn([{ type: "say", text: "First I read it. Then more." }]))).toEqual(["First I read it."])
  })

  it("splits a reply at its --- line", () => {
    expect(splitReply("Done.\n\n---\n\nDetails here.")).toEqual({ lead: "Done.", details: "Details here." })
    expect(splitReply("Only a lead.")).toEqual({ lead: "Only a lead.", details: "" })
    expect(splitReply("---\nAll details")).toEqual({ lead: "All details", details: "" })
  })
})

describe("activity", () => {
  it("drops a failed step that was retried, folds runs of one kind and keeps their sums", () => {
    const cards = activityCards([
      { kind: "edit", title: "Header", added: 4 },
      { kind: "edit", title: "Hero", failed: true },
      { kind: "edit", title: "Hero", added: 6, removed: 1 },
      { kind: "read", title: "Brief", detail: "2 pages" },
      { kind: "read", title: "Brief", detail: "2 pages" },
    ])
    expect(cards).toHaveLength(2)
    expect(cards[0]).toMatchObject({ kind: "edit", count: 2, added: 10, removed: 1, title: "Header · 2" })
    expect(cards[1]).toMatchObject({ kind: "read", count: 1, lines: ["2 pages"] })
  })

  it("shows every repeat of a repeatable kind", () => {
    const cards = activityCards([{ kind: "write", title: "A" }, { kind: "write", title: "A" }], { repeatable: ["write"], plural: (_k, n) => `${n} writes` })
    expect(cards[0]).toMatchObject({ count: 2, title: "2 writes" })
  })
})

describe("wait", () => {
  it("never reaches 100% before the work does, and never moves backwards", () => {
    let prev = 0
    for (let s = 0; s <= 400; s += 5) {
      const p = percent(share(s, 60))
      expect(p).toBeLessThan(100)
      expect(p).toBeGreaterThanOrEqual(prev)
      prev = p
    }
    expect(percentText(86.555)).toBe("86.56%")
  })

  it("says the time left, then that it takes longer", () => {
    expect(waitProgress(20, 60).left).toBe(40)
    expect(waitProgress(70, 60).left).toBeNull()
    expect(shouldShowWait(20, 60)).toBe(true)
    expect(shouldShowWait(5, 60)).toBe(false)
    expect(shouldShowWait(20, 30)).toBe(false)
    expect(clockText(62)).toBe("1:02")
  })

  it("follows the phase a job is in", () => {
    const j = jobProgress({ started: 0, phases: [{ id: "a", label: "A", estimate: 10 }, { id: "b", label: "B", estimate: 30 }], at: { a: 0, b: 10 } }, 25)
    expect(j.phase).toBe("b")
    expect(j.left).toBe(15)
    expect(j.percent).toBeGreaterThan(50)
  })

  it("counts a batch by its own items, failures left out, and is null when nothing is being made", () => {
    expect(batchProgress([{ id: "a", kind: "image", state: "done" }, { id: "b", kind: "image", state: "making", progress: 50 }, { id: "c", kind: "video", state: "failed" }])).toEqual({ percent: 75, kind: "image", count: 2 })
    expect(batchProgress([{ id: "a", kind: "image", state: "done" }])).toBeNull()
  })
})

describe("fold", () => {
  it("opens on movement, holds at least the idle time, and folds when quiet", () => {
    let s = foldStep(initialFold(), { type: "activity", at: 0 })
    expect(s.open).toBe(true)
    expect(foldStep(s, { type: "tick", at: 5000 }).open).toBe(true)
    s = foldStep(s, { type: "tick", at: 13000 })
    expect(s.open).toBe(false)
  })

  it("never folds while held, and an opening by hand waits for new movement", () => {
    let s = foldStep(foldStep(initialFold(), { type: "activity", at: 0 }), { type: "hold", on: true })
    expect(foldStep(s, { type: "tick", at: 60000 }).open).toBe(true)
    s = foldStep(foldStep(initialFold(), { type: "activity", at: 0 }), { type: "open", at: 1000 })
    expect(foldStep(s, { type: "tick", at: 60000 }).open).toBe(true)
  })
})

describe("camera", () => {
  it("fits content inside the view with a margin", () => {
    const v = fitView({ x: 0, y: 0, w: 1000, h: 500 }, { w: 532, h: 400 }, 16)
    expect(v.k).toBeCloseTo(0.5)
    expect(v.x).toBeCloseTo(16)
  })

  it("zooms about a point, which stays put", () => {
    const v = zoomAt({ x: 0, y: 0, k: 1 }, { x: 100, y: 100 }, 2, 0.1, 4)
    expect(v).toEqual({ x: -100, y: -100, k: 2 })
    expect(zoomAt(v, { x: 0, y: 0 }, 100, 0.1, 4).k).toBe(4)
  })

  it("pinches: two fingers apart doubles the zoom", () => {
    const v = pinch({ x: 0, y: 0, k: 1 }, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 0 }, { x: 200, y: 0 }, 0.1, 4)
    expect(v.k).toBeCloseTo(2)
  })

  it("draws a curved path that starts and ends where asked", () => {
    const p = cursorPath({ x: 0, y: 0 }, { x: 100, y: 0 })
    expect(p[0]).toEqual({ x: 0, y: 0 })
    expect(p.at(-1)).toEqual({ x: 100, y: 0 })
    expect(p[6]!.y).not.toBe(0)
    expect(travelMs(1600, 400)).toBeGreaterThan(travelMs(0, 400))
    expect(bounds([{ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 5, w: 10, h: 10 }])).toEqual({ x: 0, y: 0, w: 30, h: 15 })
  })
})

describe("board", () => {
  const empty: BoardData = { pages: board.pages, groups: board.groups, nodes: [] }

  it("applies writes: adds, updates and removes cards; a look changes nothing", () => {
    const b = applyWrites(empty, [...boardWrites, { node: "ilan", op: "remove" }, { node: "mara", op: "look", doing: "Finding a photo" }])
    expect(b.nodes.map((n) => n.id)).toEqual(["mara", "bakery"])
    expect(b.nodes[0]!.fields[0]).toMatchObject({ key: "role", value: "A baker who wants to leave" })
    expect(writesByPage(boardWrites)).toEqual({ cast: 3, places: 1 })
  })

  it("says what the agent does now", () => {
    expect(liveNow(boardWrites.slice(0, 2), defaultWords.board)?.caption).toBe("Writing mara · role")
    expect(liveNow([{ node: "x", op: "look" }], defaultWords.board)?.caption).toBe("Looking")
  })

  it("plays the board toward the target one step at a time, a list one entry at a time, and ends on it", () => {
    let shown = empty
    let on: string | null = null
    const seen: string[] = []
    for (let i = 0; i < 100; i++) {
      const s = nextPlayStep(shown, board, on)
      if (!s) break
      seen.push(`${s.node}:${s.kind}${s.field ? `:${s.field}` : ""}${s.index !== undefined ? `#${s.index}` : ""}`)
      shown = s.apply(shown)
      on = s.node
    }
    expect(seen[0]).toBe("mara:add")
    expect(seen).toContain("mara:text:traits#2")
    expect(JSON.stringify(shown.nodes.map((n) => n.id).sort())).toBe(JSON.stringify(board.nodes.map((n) => n.id).sort()))
    expect(nextPlayStep(shown, board, on)).toBeNull()
    expect(playStepsLeft(empty, board)).toBe(seen.length)
  })

  it("times a step like a person, faster when far behind", () => {
    const s = nextPlayStep({ ...empty, nodes: [{ id: "mara", page: "cast", kind: "person", fields: [] }] }, board, "mara")!
    const calm = playTiming(s, true, { jitter: 0 })
    const fast = playTiming(s, true, { jitter: 0, pace: 2 })
    expect(calm.type).toBeGreaterThan(0)
    expect(fast.travel).toBeCloseTo(calm.travel / 2)
    expect(idTone("mara")).toBe(idTone("mara"))
    expect(idTone("mara")).toBeGreaterThanOrEqual(1)
  })
})

describe("message", () => {
  it("groups and toggles reactions", () => {
    const list = toggleReaction([{ emoji: "👍", by: "agent" }], "👍", "person")
    expect(groupReactions(list)).toEqual([{ emoji: "👍", person: true, agent: true }])
    expect(toggleReaction(list, "👍", "person")).toEqual([{ emoji: "👍", by: "agent" }])
  })

  it("sends on Enter, breaks the line on Shift+Enter, never sends mid composition, and breaks on touch", () => {
    expect(enterAction({ key: "Enter" })).toBe("send")
    expect(enterAction({ key: "Enter", shiftKey: true })).toBe("newline")
    expect(enterAction({ key: "Enter", isComposing: true })).toBe("none")
    expect(enterAction({ key: "Enter" }, true)).toBe("newline")
    expect(enterAction({ key: "Enter", metaKey: true }, true)).toBe("send")
  })

  it("lays out answers in rows of two, the main one wide when the count is odd", () => {
    expect(actionSpans(1)).toEqual([2])
    expect(actionSpans(2)).toEqual([1, 1])
    expect(actionSpans(3)).toEqual([2, 1, 1])
    expect(actionSpans(3, 2)).toEqual([1, 1, 2])
  })
})

describe("words and timing", () => {
  it("lays a host's words over the defaults one group deep", () => {
    const w = mergeWords({ agent: "Qoo", composer: { send: "Senden" } })
    expect(w.agent).toBe("Qoo")
    expect(w.composer.send).toBe("Senden")
    expect(w.composer.stop).toBe(defaultWords.composer.stop)
    expect(mergeTiming({ captionCps: 60 })).toEqual({ ...defaultTiming, captionCps: 60 })
  })
})
