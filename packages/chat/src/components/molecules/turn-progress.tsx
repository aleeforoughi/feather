import * as React from "react"
import { ChevronDown, Circle, type LucideIcon } from "lucide-react"
import { Icon, cn } from "@aleeforoughi/feather-react"
import type { ActivityCard, ActivityOptions } from "../../core/activity"
import { allSteps, currentCards, doneStages, liveLines, type TurnState } from "../../core/turn"
import { useChat } from "../../context"
import { useNow } from "../../hooks"

/** Icons for the host's step kinds ("read", "edit", "search"…); a quiet circle for any other. */
export type KindIcons = Record<string, LucideIcon>

export interface ActivityRowProps {
  card: ActivityCard
  icons?: KindIcons
  /** How many of its lines show before "N more". */
  lines?: number
  className?: string
}

/** One activity card: what was done, how many times, its first lines, and what it added and removed. */
export function ActivityRow({ card, icons, lines = 2, className }: ActivityRowProps) {
  const { words } = useChat()
  const shown = card.lines.slice(0, lines)
  const rest = card.lines.length - shown.length
  return (
    <li data-slot="chat-activity" data-variant={card.kind} className={cn("flex min-w-0 gap-3", className)}>
      <span data-slot="chat-activity-icon" className="flex size-6 shrink-0 items-center justify-center text-fg-secondary">
        <Icon icon={icons?.[card.kind] ?? Circle} size={16} />
      </span>
      <div data-slot="chat-activity-body" className="flex min-w-0 flex-1 flex-col gap-1">
        <p data-slot="chat-activity-title" className="flex min-w-0 items-baseline gap-2 type-body-sm text-fg-primary">
          <span data-slot="chat-activity-name" className="truncate">{card.title}</span>
          {card.count > 1 ? <span data-slot="chat-activity-count" className="shrink-0 type-caption text-fg-secondary tabular-nums">×{card.count}</span> : null}
          {card.added ? <span data-slot="chat-activity-added" className="shrink-0 type-caption text-fg-secondary tabular-nums">+{card.added}</span> : null}
          {card.removed ? <span data-slot="chat-activity-removed" className="shrink-0 type-caption text-fg-secondary tabular-nums">−{card.removed}</span> : null}
        </p>
        {shown.map((l, i) => (
          <p key={i} data-slot="chat-activity-line" className="truncate type-caption text-fg-secondary">
            {l}
          </p>
        ))}
        {rest > 0 ? <p data-slot="chat-activity-more" className="type-caption text-fg-secondary">{words.more(rest)}</p> : null}
      </div>
    </li>
  )
}

export interface TurnProgressProps {
  turn: TurnState
  /** Labels for the host's stage ids ("plan" → "Planning"); the id itself otherwise. */
  stageLabel?: (stage: string) => string
  icons?: KindIcons
  options?: ActivityOptions
  className?: string
}

/**
 * The stage running now, while the turn runs: its name, one line of what it found that changes every few seconds, and its
 * steps as activity cards (failures retried are dropped, repeats folded). What already finished lives in TurnRecord.
 */
export function TurnProgress({ turn, stageLabel, icons, options, className }: TurnProgressProps) {
  const { timing } = useChat()
  const stage = turn.stages.at(-1)
  const lines = liveLines(turn)
  const now = useNow(timing.liveLineMs, lines.length > 1)
  const line = lines.length ? lines[Math.floor(now / timing.liveLineMs) % lines.length] : undefined
  const cards = currentCards(turn, options)
  if (!stage) return null
  return (
    <div data-slot="chat-turn-progress" className={cn("flex min-w-0 flex-col gap-3", className)}>
      <p data-slot="chat-turn-stage" className="flex items-center gap-2 type-label text-fg-primary">
        <span data-slot="chat-turn-stage-dot" aria-hidden="true" className="size-2 rounded-full bg-chat-state-active motion-loading" />
        {stageLabel?.(stage.stage) ?? stage.stage}
      </p>
      {line ? (
        <p key={line} data-slot="chat-turn-line" className="type-body-sm text-fg-secondary chat-enter">
          {line}
        </p>
      ) : null}
      {cards.length ? (
        <ul data-slot="chat-turn-cards" className="flex flex-col gap-3">
          {cards.map((c, i) => (
            <ActivityRow key={`${c.kind}-${i}`} card={c} icons={icons} />
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export interface TurnRecordProps {
  turn: TurnState
  /** The turn still runs: its last stage is current, not done. */
  running?: boolean
  stageLabel?: (stage: string) => string
  icons?: KindIcons
  options?: ActivityOptions
  /** Open at first. */
  defaultOpen?: boolean
  className?: string
}

/**
 * What the agent did, folded under one line ("What I did · 12 steps") so the answer stays in front: open it to see every
 * finished stage with its story and its activity cards. The record is never hidden, only folded.
 */
export function TurnRecord({ turn, running = false, stageLabel, icons, options, defaultOpen = false, className }: TurnRecordProps) {
  const { words } = useChat()
  const [open, setOpen] = React.useState(defaultOpen)
  const id = React.useId()
  const done = doneStages(turn, running, options)
  const count = allSteps(turn).length
  if (!done.length) return null
  return (
    <div data-slot="chat-turn-record" data-variant={open ? "open" : "folded"} className={cn("flex min-w-0 flex-col gap-2", className)}>
      <button
        type="button"
        data-slot="chat-turn-record-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="hit-area inline-flex w-fit items-center gap-2 rounded-control type-body-sm text-fg-secondary motion-hover hover:text-fg-primary"
      >
        <span data-slot="chat-turn-record-label">
          {words.turnDone} · {words.steps(count)}
        </span>
        <Icon icon={ChevronDown} size={16} className={cn("motion-state", open && "rotate-180")} />
      </button>
      <div id={id} data-slot="chat-turn-record-fold" data-folded={open ? undefined : ""} className="chat-fold" inert={!open}>
        <div data-slot="chat-turn-record-body">
          <ol data-slot="chat-turn-record-stages" className="flex flex-col gap-4 border-s border-line-secondary ps-4">
            {done.map((s, i) => (
              <li key={`${s.stage}-${i}`} data-slot="chat-turn-record-stage" className="flex flex-col gap-2">
                <p data-slot="chat-turn-record-stage-name" className="type-label text-fg-primary">
                  {stageLabel?.(s.stage) ?? s.stage}
                </p>
                {s.story.map((l, j) => (
                  <p key={j} data-slot="chat-turn-record-story" className="type-body-sm text-fg-secondary">
                    {l}
                  </p>
                ))}
                {s.cards.length ? (
                  <ul data-slot="chat-turn-record-cards" className="flex flex-col gap-3">
                    {s.cards.map((c, j) => (
                      <ActivityRow key={`${c.kind}-${j}`} card={c} icons={icons} />
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
