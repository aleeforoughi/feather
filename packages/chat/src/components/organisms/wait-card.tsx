import * as React from "react"
import { Hourglass, ImageIcon, Play } from "lucide-react"
import { Button, Icon, Progress, cn } from "@aleeforoughi/feather-react"
import { batchProgress, jobProgress, type Eta, type MediaJob } from "../../core/wait"
import { useChat } from "../../context"
import { useNow } from "../../hooks"
import { GeneratingGlow } from "../atoms/generating-glow"
import { HonestPercent } from "../atoms/honest-percent"
import { WaitMeter } from "../molecules/wait-meter"
import { WidgetActions, WidgetCard } from "../molecules/widget-card"

export interface WaitCardProps {
  /** A long step: its label, measured estimate and clock (TurnState.wait). */
  wait?: { label: string; estimate: number; seq: number }
  /** A job with phases (TurnState.eta, its times in epoch seconds): the percentage and time left follow the phase it is in. */
  eta?: Eta
  /** Pictures and films being made (TurnState.media): their combined progress. */
  media?: Record<string, MediaJob>
  /**
   * Something to do while waiting, shown only while pictures or films are made (the host's own: a small game, tips). The
   * card never decides it; it only gives it room.
   */
  slot?: React.ReactNode
  /** A fixed time (epoch ms) to show the phased job at, instead of the live clock (a still for a snapshot or a server render). */
  now?: number
  className?: string
}

/** Waiting, said honestly: what it waits on, a moving percentage and the time left, for a step, a phased job or a batch of media. */
export function WaitCard({ wait, eta, media, slot, now: fixed, className }: WaitCardProps) {
  const { words } = useChat()
  const tick = useNow(1000, Boolean(eta) && fixed === undefined)
  const now = fixed ?? tick
  const batch = batchProgress(media)
  const job = eta ? jobProgress(eta, now / 1000) : null
  if (!wait && !job && !batch) return null
  return (
    <WidgetCard icon={Hourglass} tone="live" title={batch ? words.wait.making(batch.kind, batch.count) : (job?.label ?? wait?.label ?? words.working)} className={className}>
      {job ? (
        <div data-slot="chat-wait-job" className="flex flex-col gap-2">
          <p data-slot="chat-wait-head" className="flex items-baseline justify-between gap-3 type-body-sm">
            <span data-slot="chat-wait-phase" className="truncate text-fg-primary">{job.label}</span>
            <HonestPercent value={job.percent} className="text-fg-secondary" />
          </p>
          <Progress value={job.percent} aria-label={job.label} />
          <p data-slot="chat-wait-left" className="type-caption text-fg-secondary">{job.left === null ? words.wait.longer : words.wait.left(job.left)}</p>
        </div>
      ) : batch ? (
        <div data-slot="chat-wait-batch" className="flex flex-col gap-2">
          <p data-slot="chat-wait-head" className="flex items-baseline justify-end type-body-sm">
            <HonestPercent value={batch.percent} className="text-fg-secondary" />
          </p>
          <Progress value={batch.percent} aria-label={words.wait.making(batch.kind, batch.count)} />
        </div>
      ) : wait ? (
        <WaitMeter label={wait.label} estimate={wait.estimate} seq={wait.seq} />
      ) : null}
      {batch && slot ? <div data-slot="chat-wait-slot" className="overflow-hidden rounded-control">{slot}</div> : null}
    </WidgetCard>
  )
}

export interface MadeCardProps {
  /** The pictures and films of the batch, in order. */
  jobs: readonly MediaJob[]
  /** Open one (a lightbox, the gallery). */
  onOpen?: (job: MediaJob) => void
  /** Carry on with the work once they are made. */
  onContinue?: () => void
  className?: string
}

/** Pictures or films being made, then made: a tile each, glowing with its own percentage until it lands, then "Ready! Continue?". */
export function MadeCard({ jobs, onOpen, onContinue, className }: MadeCardProps) {
  const { words } = useChat()
  if (!jobs.length) return null
  const kind = jobs.some((j) => j.kind === "video") ? "video" : "image"
  const done = jobs.every((j) => j.state === "done" || j.state === "failed")
  return (
    <WidgetCard
      icon={kind === "video" ? Play : ImageIcon}
      tone={done ? "neutral" : "live"}
      title={done ? words.wait.made(kind, jobs.length) : words.wait.making(kind, jobs.length)}
      className={className}
      actions={
        done && onContinue ? (
          <WidgetActions>
            <Button onClick={onContinue} data-slot="chat-made-continue" className="w-full">{words.wait.ready}</Button>
          </WidgetActions>
        ) : null
      }
    >
      <ul data-slot="chat-made-grid" className={cn("grid gap-2", jobs.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
        {jobs.map((j) => (
          <li key={j.id} data-slot="chat-made-tile" data-variant={j.state} className="relative h-(--chat-media-tile) overflow-hidden rounded-control bg-chat-media">
            {j.state === "done" && j.url ? (
              <button type="button" data-slot="chat-made-open" onClick={() => onOpen?.(j)} aria-label={j.label ?? words.wait.made(j.kind, 1)} className="hit-area size-full">
                {j.kind === "video" ? (
                  <video data-slot="chat-made-video" src={j.url} muted playsInline className="size-full object-cover" />
                ) : (
                  <img data-slot="chat-made-img" src={j.url} alt={j.label ?? ""} className="size-full object-cover chat-enter" />
                )}
              </button>
            ) : (
              <>
                {j.state !== "failed" ? <GeneratingGlow /> : null}
                <span data-slot="chat-made-state" className="absolute inset-0 flex items-center justify-center type-caption text-chat-media-ink">
                  {j.state === "failed" ? words.stop.failed : j.progress !== undefined ? <HonestPercent value={j.progress} /> : <Icon icon={kind === "video" ? Play : ImageIcon} size={20} />}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </WidgetCard>
  )
}
