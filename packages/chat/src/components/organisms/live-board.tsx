import * as React from "react"
import { Box, ImageIcon, Music, Play, type LucideIcon } from "lucide-react"
import { Icon, cn, themeMotion } from "@aleeforoughi/feather-react"
import { idTone, nextPlayStep, playStepsLeft, playTiming, writesByPage, type BoardData, type BoardMedia, type BoardNode, type BoardWrite, type PlayStep } from "../../core/board"
import type { Point } from "../../core/camera"
import { useChat } from "../../context"
import { useMotion, useSize } from "../../hooks"
import { AgentCursor } from "../atoms/agent-cursor"
import { BoardPort, ToneMark } from "../atoms/board-marks"
import { GeneratingGlow } from "../atoms/generating-glow"
import { HonestPercent } from "../atoms/honest-percent"
import { StepChips } from "../molecules/step-chips"
import { TypeOut } from "../molecules/type-out"

const MEDIA_ICON = { image: ImageIcon, video: Play, audio: Music } as const

function MediaTile({ m }: { m: BoardMedia }) {
  const making = Boolean(m.making)
  return (
    <li data-slot="chat-board-media" data-variant={making ? "making" : m.kind} className="relative aspect-video overflow-hidden rounded-inset bg-chat-media">
      {!making && (m.thumb || m.url) && m.kind !== "audio" ? (
        <img data-slot="chat-board-media-img" src={m.thumb ?? m.url} alt={m.label ?? ""} className="size-full object-cover chat-enter" />
      ) : (
        <span data-slot="chat-board-media-state" className="absolute inset-0 flex items-center justify-center type-caption text-chat-media-ink">
          {making && m.making?.progress !== undefined ? <HonestPercent value={m.making.progress} /> : <Icon icon={MEDIA_ICON[m.kind]} size={20} />}
        </span>
      )}
      {making ? <GeneratingGlow /> : null}
    </li>
  )
}

export interface BoardCardProps {
  node: BoardNode
  /** The field typing now ("title" for the title), with the list entry's index. */
  typing?: { field: string; index?: number } | null
  /** It has an input (it uses others) and an output (others use it). */
  input?: boolean
  output?: boolean
  icons?: Record<string, LucideIcon>
  /** The person opened it (a ring grows out once). */
  picked?: boolean
  onOpen?: (id: string) => void
}

/** One card on the board: its identity tone, kind and title, its pictures, its own steps, and its fields, typing as they are written. */
export function BoardCard({ node, typing, input = false, output = false, icons, picked = false, onOpen }: BoardCardProps) {
  const { words } = useChat()
  const tone = idTone(node.id)
  return (
    <article
      data-slot="chat-board-card"
      data-node={node.id}
      data-tone={tone}
      data-variant={typing ? "writing" : "still"}
      className={cn("relative flex min-w-0 flex-col gap-3 rounded-card border bg-chat-node p-4 shadow-1 chat-enter motion-state", typing ? "border-chat-agent" : "border-line-secondary", picked && "chat-picked")}
    >
      {input ? <BoardPort side="start" /> : null}
      {output ? <BoardPort side="end" /> : null}
      <header data-slot="chat-board-card-head" className="flex min-w-0 items-center gap-2">
        <span data-slot="chat-board-card-kind" className="flex size-6 shrink-0 items-center justify-center rounded-inset bg-chat-node-inset text-chat-id">
          <Icon icon={icons?.[node.kind] ?? Box} size={16} />
        </span>
        <h4 data-slot="chat-board-card-title" data-field="title" className="min-w-0 flex-1 truncate type-label text-fg-primary">
          {onOpen ? (
            <button type="button" data-slot="chat-board-card-open" onClick={() => onOpen(node.id)} className="hit-area max-w-full truncate text-start hover:underline">
              {node.title ?? words.board.notYet}
            </button>
          ) : typing?.field === "title" && node.title ? (
            <TypeOut text={node.title} />
          ) : (
            (node.title ?? <span data-slot="chat-board-card-untitled" className="text-fg-secondary">{words.board.notYet}</span>)
          )}
        </h4>
      </header>
      {node.media?.length ? (
        <ul data-slot="chat-board-card-media" className={cn("grid gap-2", node.media.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
          {node.media.map((m) => (
            <MediaTile key={m.id} m={m} />
          ))}
        </ul>
      ) : null}
      {node.steps?.length ? <StepChips steps={node.steps} /> : null}
      {node.fields.length ? (
        <dl data-slot="chat-board-card-fields" className="flex flex-col gap-2">
          {node.fields.map((f) => {
            const now = typing?.field === f.key
            return (
              <div key={f.key} data-slot="chat-board-field" data-field={f.key} data-variant={now ? "writing" : "still"} className="flex flex-col gap-1 rounded-inset bg-chat-node-inset px-3 py-2">
                <dt data-slot="chat-board-field-label" className="type-caption text-fg-secondary">{f.label}</dt>
                <dd data-slot="chat-board-field-value" className="type-body-sm text-fg-primary">
                  {Array.isArray(f.value) ? (
                    <ul data-slot="chat-board-field-list" className="flex flex-col gap-1">
                      {f.value.map((v, i) => (
                        <li key={i} data-slot="chat-board-field-entry" className="flex items-start gap-2">
                          <ToneMark className="mt-2" />
                          {now && typing?.index === i ? <TypeOut text={v} /> : v}
                        </li>
                      ))}
                    </ul>
                  ) : now && f.value ? (
                    <TypeOut text={f.value} />
                  ) : (
                    (f.value ?? "")
                  )}
                </dd>
              </div>
            )
          })}
        </dl>
      ) : null}
    </article>
  )
}

type Edge = { id: string; d: string; tone: number }

/** Curves from each used card's output port to the input port of the card that uses it, measured from the laid-out cards. */
function useEdges(root: React.RefObject<HTMLDivElement | null>, nodes: readonly BoardNode[], size: { w: number; h: number }): { edges: Edge[]; w: number; h: number } {
  const [edges, setEdges] = React.useState<{ edges: Edge[]; w: number; h: number }>({ edges: [], w: 0, h: 0 })
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const base = el.getBoundingClientRect()
    const port = (id: string, side: "start" | "end"): Point | null => {
      const p = el.querySelector(`[data-node="${CSS.escape(id)}"] > [data-slot="chat-port"][data-variant="${side}"]`)
      if (!p) return null
      const r = p.getBoundingClientRect()
      return { x: r.left + r.width / 2 - base.left + el.scrollLeft, y: r.top + r.height / 2 - base.top + el.scrollTop }
    }
    const out: Edge[] = []
    for (const n of nodes) {
      for (const from of n.links ?? []) {
        const a = port(from, "end")
        const b = port(n.id, "start")
        if (!a || !b) continue
        const bend = Math.max(40, Math.abs(b.x - a.x) / 2) * (b.x >= a.x ? 1 : -1)
        out.push({ id: `${from}>${n.id}`, tone: idTone(from), d: `M ${a.x} ${a.y} C ${a.x + bend} ${a.y}, ${b.x - bend} ${b.y}, ${b.x} ${b.y}` })
      }
    }
    const next = { edges: out, w: el.scrollWidth, h: el.scrollHeight }
    // Measured from the laid-out cards: the DOM is the source, so the curves follow it after layout.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEdges((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
  }, [root, nodes, size.w, size.h])
  return edges
}

export interface LiveBoardProps {
  /** The board as stored now: playback walks the shown board toward it one human-sized step at a time. */
  data: BoardData
  /** The agent's writes as they streamed (page tab counts); optional. */
  writes?: readonly BoardWrite[]
  /** The page shown; uncontrolled (following the agent) without it. */
  page?: string
  onPageChange?: (page: string) => void
  /** Play the agent's work as a person would; false shows the stored board at once (history, reduced motion always). */
  play?: boolean
  /** Icons for the host's node kinds. */
  icons?: Record<string, LucideIcon>
  /** The person opened a card. */
  onOpen?: (id: string) => void
  /** The step playing now (to drive a caption elsewhere). */
  onStep?: (step: PlayStep | null) => void
  className?: string
}

/**
 * The live film board: pages of grouped cards that the agent fills in while the person watches. A card appears, its title
 * types, its pictures land and glow while they are made, each field types out, a list grows one entry at a time; curves in
 * each item's own tone join what uses it. The agent's cursor goes to each card before it writes, and the board follows it
 * from page to page unless the person picks a page. Nothing ever runs ahead of what is stored.
 */
export function LiveBoard({ data, writes, page, onPageChange, play = true, icons, onOpen, onStep, className }: LiveBoardProps) {
  const { words, timing } = useChat()
  const { reduced } = useMotion("page")
  const live = play && !reduced
  const [shown, setShown] = React.useState<BoardData>(() => (live ? { ...data, nodes: [] } : data))
  const [cur, setCur] = React.useState<{ step: PlayStep; phase: "moving" | "typing"; n: number; t: ReturnType<typeof playTiming> } | null>(null)
  const [ownPage, setOwnPage] = React.useState<string | null>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const size = useSize(root)
  const [cursor, setCursor] = React.useState<Point | null>(null)
  const last = React.useRef<string | null>(null)
  const count = React.useRef(0)

  // Playback: one step at a time, at a person's pace (faster when far behind). Picking the step and playing it are two effects,
  // so starting a step never cancels its own timers.
  React.useEffect(() => {
    if (!live || cur) return
    const step = nextPlayStep(shown, data, last.current)
    if (!step) {
      onStep?.(null)
      return
    }
    const behind = playStepsLeft(shown, data, 40)
    const pace = behind > 24 ? 3 : behind > 10 ? 1.8 : 1
    const t = playTiming(step, step.node !== last.current, { pace, unit: themeMotion("state").duration * 1000, cps: timing.boardCps, maxTypeMs: timing.boardTypeMaxMs })
    last.current = step.node
    count.current += 1
    setCur({ step, phase: "moving", n: count.current, t })
    onStep?.(step)
  }, [live, cur, shown, data, timing.boardCps, timing.boardTypeMaxMs, onStep])

  const playing = live ? cur : null
  const playingN = playing?.n
  React.useEffect(() => {
    if (!playing) return
    const { step, t } = playing
    const id = window.setTimeout(() => {
      setShown((b) => step.apply(b))
      setCur((c) => (c && c.step === step ? { ...c, phase: "typing" } : c))
    }, t.travel + t.settle)
    const done = window.setTimeout(() => setCur((c) => (c && c.step === step ? null : c)), t.travel + t.settle + t.type + t.after)
    return () => {
      window.clearTimeout(id)
      window.clearTimeout(done)
    }
  }, [playingN]) // eslint-disable-line react-hooks/exhaustive-deps

  const agentPage = live ? cur?.step.page : undefined
  const active = page ?? ownPage ?? agentPage ?? data.pages[0]?.id
  const choose = (p: string) => {
    if (page === undefined) setOwnPage(p === agentPage ? null : p)
    onPageChange?.(p)
  }

  // The cursor goes to the card (and the field) the step writes, and the board scrolls it into view.
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || !live || !cur || cur.step.page !== active) {
      setCursor(null)
      return
    }
    const card = el.querySelector<HTMLElement>(`[data-node="${CSS.escape(cur.step.node)}"]`)
    if (!card) {
      setCursor(null)
      return
    }
    const field = cur.step.kind === "title" ? card.querySelector<HTMLElement>('[data-field="title"]') : cur.step.field ? card.querySelector<HTMLElement>(`[data-field="${CSS.escape(cur.step.field)}"]`) : null
    const at = (field ?? card).getBoundingClientRect()
    const base = el.getBoundingClientRect()
    setCursor({ x: at.left - base.left + el.scrollLeft + Math.min(at.width / 3, 120), y: at.top - base.top + el.scrollTop + at.height / 2 })
    card.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "auto" : "smooth" })
  }, [cur, active, shown, reduced, live])

  const counts = writes ? writesByPage(writes) : {}
  // Not playing: the stored board, whole.
  const board = live ? shown : data
  const nodes = board.nodes.filter((n) => n.page === active)
  const used = new Set(nodes.flatMap((n) => n.links ?? []))
  const groups = (board.groups ?? []).filter((g) => g.page === active)
  const loose = nodes.filter((n) => !n.group || !groups.some((g) => g.id === n.group))
  const { edges, w: edgeW, h: edgeH } = useEdges(root, nodes, size)
  const typing = (n: BoardNode) => (live && cur && cur.phase === "typing" && cur.step.node === n.id ? { field: cur.step.kind === "title" ? "title" : (cur.step.field ?? ""), index: cur.step.index } : null)
  const card = (n: BoardNode) => <BoardCard key={n.id} node={n} typing={typing(n)} input={Boolean(n.links?.length)} output={used.has(n.id)} icons={icons} onOpen={onOpen} />

  return (
    <div data-slot="chat-board" data-variant={live && cur ? "playing" : "still"} className={cn("flex size-full min-h-0 flex-col", className)}>
      {data.pages.length > 1 ? (
        <div data-slot="chat-board-pages" role="tablist" aria-label={words.board.pages} className="flex shrink-0 gap-1 overflow-x-auto border-b border-line-secondary px-3 py-2">
          {data.pages.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              data-slot="chat-board-page"
              data-variant={p.id === active ? "active" : p.id === agentPage ? "agent" : "idle"}
              aria-selected={p.id === active}
              onClick={() => choose(p.id)}
              className={cn("hit-area inline-flex h-8 shrink-0 items-center gap-2 rounded-control px-3 type-body-sm motion-hover", p.id === active ? "bg-surface-selected text-fg-primary" : "text-fg-secondary hover:bg-surface-hover")}
            >
              {p.id === agentPage ? <span data-slot="chat-board-page-agent" aria-hidden="true" className="size-2 rounded-full bg-chat-agent motion-loading" /> : null}
              {p.label}
              {counts[p.id] ? <span data-slot="chat-board-page-count" className="type-caption text-fg-secondary tabular-nums">{counts[p.id]}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
      <div ref={root} data-slot="chat-board-canvas" role="tabpanel" className="relative min-h-0 flex-1 overflow-auto chat-dots">
        <svg data-slot="chat-board-edges" aria-hidden="true" className="pointer-events-none absolute left-0 top-0 overflow-visible" width={edgeW} height={edgeH}>
          {edges.map((e) => (
            <path key={e.id} d={e.d} data-tone={e.tone} fill="none" strokeWidth="1.5" className="stroke-chat-id" />
          ))}
        </svg>
        <div data-slot="chat-board-content" className="relative flex flex-col gap-8 p-6">
          {!nodes.length ? <p data-slot="chat-board-empty" className="type-body-sm text-fg-secondary">{words.board.empty}</p> : null}
          {groups.map((g) => {
            const inside = nodes.filter((n) => n.group === g.id)
            if (!inside.length) return null
            return (
              <section key={g.id} data-slot="chat-board-group" aria-label={g.label} className="flex flex-col gap-3 rounded-card bg-chat-group p-4">
                <h3 data-slot="chat-board-group-tab" className="w-fit rounded-control bg-chat-node px-3 py-1 type-label text-fg-primary">{g.label}</h3>
                <div data-slot="chat-board-group-cards" className="grid grid-cols-[repeat(auto-fill,minmax(var(--chat-board-card),1fr))] gap-8">{inside.map(card)}</div>
              </section>
            )
          })}
          {loose.length ? <div data-slot="chat-board-cards" className="grid grid-cols-[repeat(auto-fill,minmax(var(--chat-board-card),1fr))] gap-8">{loose.map(card)}</div> : null}
        </div>
        <AgentCursor to={cursor} click={live && cur?.phase === "typing" ? cur.n : undefined} />
      </div>
    </div>
  )
}
