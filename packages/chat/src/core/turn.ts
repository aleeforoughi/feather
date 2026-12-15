// A turn of the conversation, followed as events. The host streams what its engine does; these events fold into one
// TurnState that every chat part reads: the stages (reading → planning → … → reviewing, or the host's own), the steps,
// the live caption, the question or approval that waits for the person, honest waiting, pictures and films being made,
// and how the turn ended. Pure: an event in, a new state out. Nothing here names a product or a model.

import { activityCards, type ActivityCard, type ActivityOptions, type TurnStep } from "./activity"
import type { Eta, MediaJob } from "./wait"

/** One-tap answer: its label is shown, its `send` is what is sent as the person's message. */
export type Choice = { label: string; send: string }

export type ApprovalRequest = {
  /** What is approved, in a few words. */
  subject: string
  /** The exact version: approving it never approves anything newer. */
  version: string
  /** One or two sentences: what changed in this version. */
  summary: string
  /** What approving it makes final. */
  affects: string[]
  /** A preview of exactly this version. */
  preview?: { kind: "image" | "page"; url: string }
  /** Why it is asked now (folds under "Why?"). */
  why?: string
  /** What approving costs, in the host's own words ("$4.20"); shown on Approve. */
  price?: string
}

export type TurnEvent =
  | { type: "stage"; stage: string }
  | { type: "step"; step: TurnStep }
  | { type: "note"; stage?: string; lines: string[]; kind?: "story" | "facts" }
  | { type: "say"; text: string }
  | { type: "caption"; text: string; target?: string }
  | { type: "question"; lead?: string; question: string; choices?: Choice[]; recommended?: string }
  | { type: "suggest"; choices: Choice[] }
  | { type: "approval"; request: ApprovalRequest }
  | { type: "wait"; label: string; estimate: number }
  | { type: "wait-done" }
  | { type: "eta"; started: number; phases: { id: string; label: string; estimate: number }[] }
  | { type: "eta-phase"; id: string; at: number }
  | { type: "media"; job: MediaJob }
  | { type: "movement" }
  | { type: "result"; text: string; cost?: number | null; ms?: number | null }
  | { type: "stopped"; text: string; resume?: string }
  | { type: "error"; text: string }
  | { type: "end"; status: "done" | "stopped" | "failed" | "lost" }

/** One stage of the turn: its steps (the detail lines) and the story lines the host sent for it. */
export type StageRun = { stage: string; steps: TurnStep[]; story: string[]; facts: string[]; said: string[] }

export type TurnState = {
  /** Stages in the order they started; the last one is current while the turn runs. */
  stages: StageRun[]
  narration: string[]
  /** What the agent is doing right now, and the line before it. `seq` grows with each new line. */
  caption?: { text: string; seq: number; target?: string }
  prevCaption?: string
  question?: { lead?: string; question: string; choices: Choice[]; recommended?: string }
  suggest?: Choice[]
  approval?: ApprovalRequest
  /** A long step: its label and measured estimate in seconds; `seq` restarts its clock. */
  wait?: { label: string; estimate: number; seq: number }
  eta?: Eta
  media?: Record<string, MediaJob>
  /** How many times the live surface visibly moved (the live view folds when this stops growing). */
  movement: number
  /** The live surface opened this turn (from the first real movement on, never before). */
  live: boolean
  result?: { text: string; cost: number | null; ms: number | null }
  stopped?: { text: string; resume?: string }
  /** A problem inside the work: kept for the record, while the person sees a calm line. */
  error?: string
  end?: "done" | "stopped" | "failed" | "lost"
}

export const emptyTurn = (): TurnState => ({ stages: [], narration: [], movement: 0, live: false })

/** The words the reducer itself writes into the caption: a stage's live line, and the calm lines. */
export type TurnVoice = {
  /** A stage's live line ("Reading your message…"); the stage id itself when it has none. */
  stage?: (stage: string) => string | undefined
  /** The calm line shown for a background problem. */
  calm?: string
  /** The plain line shown when the turn failed. */
  failed?: string
}

const enter = (t: TurnState, stage: string): StageRun[] => (t.stages.at(-1)?.stage === stage ? t.stages : [...t.stages, { stage, steps: [], story: [], facts: [], said: [] }])
const patchLast = (stages: StageRun[], f: (r: StageRun) => StageRun): StageRun[] => (stages.length ? [...stages.slice(0, -1), f(stages[stages.length - 1]!)] : stages)

/** Replaces the caption with a new line (the old one becomes the "just did" line); the same line again changes nothing. */
export function withCaption(t: TurnState, text: string, target?: string): TurnState {
  if (!text || t.caption?.text === text) return t
  return { ...t, caption: { text, seq: (t.caption?.seq ?? 0) + 1, ...(target ? { target } : {}) }, ...(t.caption ? { prevCaption: t.caption.text } : {}) }
}

/** The first sentence of a narration, at most `max` characters, for a one-line status. */
export function firstSentence(s: string, max = 140): string {
  const line = s.split("\n").find((x) => x.trim())?.trim() ?? ""
  const first = /^(.+?[.!?])(\s|$)/.exec(line)?.[1] ?? line
  return first.length > max ? `${first.slice(0, max - 1)}…` : first
}

/** Folds one event into the turn. */
export function applyTurnEvent(t: TurnState, e: TurnEvent, voice: TurnVoice = {}): TurnState {
  switch (e.type) {
    case "stage": {
      const u = { ...t, stages: enter(t, e.stage) }
      return withCaption(u, voice.stage?.(e.stage) ?? e.stage)
    }
    case "step": {
      const stages = t.stages.length ? t.stages : enter(t, "working")
      return { ...t, stages: patchLast(stages, (r) => ({ ...r, steps: [...r.steps, e.step] })) }
    }
    case "note": {
      const lines = e.lines.filter((l) => typeof l === "string" && l.trim()).map((l) => l.trim().slice(0, 160)).slice(0, 6)
      if (!lines.length) return t
      const key = e.kind === "facts" ? "facts" : "story"
      const stage = e.stage ?? t.stages.at(-1)?.stage ?? "working"
      const i = t.stages.findLastIndex((r) => r.stage === stage)
      const stages = i >= 0 ? t.stages : [...t.stages, { stage, steps: [], story: [], facts: [], said: [] }]
      const at = i >= 0 ? i : stages.length - 1
      return { ...t, stages: stages.map((r, j) => (j === at ? { ...r, [key]: [...r[key], ...lines].slice(0, 8) } : r)) }
    }
    case "say": {
      const said = e.text.trim()
      if (!said) return t
      const u = withCaption(t, firstSentence(said, 90))
      const stages = u.stages.length ? u.stages : enter(u, "working")
      return { ...u, narration: [...u.narration, said], stages: patchLast(stages, (r) => ({ ...r, said: [...r.said, said].slice(-4) })) }
    }
    case "caption":
      return withCaption(t, e.text, e.target)
    case "question":
      return { ...t, question: { question: e.question, choices: (e.choices ?? []).filter((c) => c.label && c.send).slice(0, 3), ...(e.lead ? { lead: e.lead } : {}), ...(e.recommended ? { recommended: e.recommended } : {}) } }
    case "suggest": {
      const choices = e.choices.filter((c) => c.label && c.send).slice(0, 3)
      return choices.length ? { ...t, suggest: choices } : t
    }
    case "approval":
      return { ...t, approval: e.request }
    case "wait":
      return { ...t, wait: { label: e.label, estimate: Math.max(10, Number(e.estimate) || 120), seq: (t.wait?.seq ?? 0) + 1 } }
    case "wait-done":
      return t.wait ? { ...t, wait: undefined } : t
    case "eta":
      return e.phases.length && e.started > 0 ? { ...t, eta: { started: e.started, phases: e.phases.map((p) => ({ ...p, estimate: Math.max(0, p.estimate) })), at: { [e.phases[0]!.id]: e.started } } } : t
    case "eta-phase":
      return t.eta && e.at > 0 ? { ...t, eta: { ...t.eta, at: { ...t.eta.at, [e.id]: e.at } } } : t
    case "media":
      return { ...t, media: { ...(t.media ?? {}), [e.job.id]: { ...(t.media?.[e.job.id] ?? {}), ...e.job } }, movement: t.movement + 1, live: true }
    case "movement":
      return { ...t, movement: t.movement + 1, live: true }
    case "result":
      return { ...t, result: { text: e.text, cost: e.cost ?? null, ms: e.ms ?? null } }
    case "stopped":
      return { ...t, stopped: { text: e.text, ...(e.resume ? { resume: e.resume } : {}) } }
    case "error":
      return withCaption({ ...t, error: e.text }, voice.calm ?? "")
    case "end":
      return e.status === "failed" ? withCaption({ ...t, end: e.status }, voice.failed ?? "") : { ...t, end: e.status }
  }
}

/** All events folded from the empty turn. */
export const foldTurn = (events: readonly TurnEvent[], voice?: TurnVoice): TurnState => events.reduce((t, e) => applyTurnEvent(t, e, voice), emptyTurn())

/** The lines that cycle under the live stage: its story and facts, else the first sentence of what was said in it. */
export function liveLines(t: TurnState): string[] {
  const r = t.stages.at(-1)
  if (!r) return []
  if (r.story.length || r.facts.length) return [...r.story, ...r.facts]
  const said = r.said.at(-1)
  return said ? [firstSentence(said)] : []
}

export type DoneStage = { stage: string; story: string[]; cards: ActivityCard[] }

/** The stages already finished (while running, the last stage is current, not done), each with its steps as cards. */
export function doneStages(t: TurnState, running: boolean, options?: ActivityOptions): DoneStage[] {
  return (running ? t.stages.slice(0, -1) : t.stages).map((r) => ({ stage: r.stage, story: r.story, cards: activityCards(r.steps, options) }))
}

/** The current stage's steps as cards. */
export const currentCards = (t: TurnState, options?: ActivityOptions): ActivityCard[] => activityCards(t.stages.at(-1)?.steps ?? [], options)

/** Every step of the turn, in order. */
export const allSteps = (t: TurnState): TurnStep[] => t.stages.flatMap((r) => r.steps)

/** Whether the turn is waiting on the person (nothing more happens until they answer). */
export const needsPerson = (t: TurnState): boolean => !t.end && Boolean(t.question || t.approval)

/**
 * A reply that leads with one to three short sentences, then a line `---`, then the details: the part above is the
 * message, the rest folds under "Details". A reply without that line is all message.
 */
export function splitReply(text: string): { lead: string; details: string } {
  const m = /^[ \t]*-{3,}[ \t]*$/m.exec(text)
  if (!m) return { lead: text.trim(), details: "" }
  const lead = text.slice(0, m.index).trim()
  const details = text.slice(m.index + m[0].length).trim()
  return lead ? { lead, details } : { lead: details, details: "" }
}
