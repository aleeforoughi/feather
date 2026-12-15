import { Progress, cn } from "@aleeforoughi/feather-react"
import { waitProgress } from "../../core/wait"
import { useChat } from "../../context"
import { useElapsed } from "../../hooks"
import { HonestPercent } from "../atoms/honest-percent"

export interface WaitMeterProps {
  /** What it waits on, in plain words ("Making the video"). */
  label: string
  /** The measured estimate, in seconds. */
  estimate: number
  /** Restarts the clock (TurnState.wait.seq). */
  seq?: number
  /** A known share (0 to 1) instead of the clock's estimate (a maker that reports its progress). */
  share?: number
  /** It finished. */
  done?: boolean
  className?: string
}

/**
 * An honest wait: what it waits on, a percentage that keeps moving but never reaches 100% before the work does, and the time
 * left, which turns into "taking a little longer than usual" past the estimate instead of a number that lies.
 */
export function WaitMeter({ label, estimate, seq = 0, share, done = false, className }: WaitMeterProps) {
  const { words } = useChat()
  const elapsed = useElapsed(seq)
  const clock = waitProgress(elapsed, estimate)
  const pct = share !== undefined ? Math.min(99.99, Math.max(0.01, share * 100)) : clock.percent
  const left = done ? null : clock.left
  return (
    <div data-slot="chat-wait-meter" data-variant={done ? "done" : left === null ? "longer" : "running"} className={cn("flex flex-col gap-2", className)}>
      <p data-slot="chat-wait-head" className="flex items-baseline justify-between gap-3 type-body-sm">
        <span data-slot="chat-wait-label" className="truncate text-fg-primary">{label}</span>
        <HonestPercent value={pct} done={done} className="type-body-sm text-fg-secondary" />
      </p>
      <Progress value={done ? 100 : pct} aria-label={label} />
      <p data-slot="chat-wait-left" className="type-caption text-fg-secondary">
        {done ? words.wait.ready : left === null ? words.wait.longer : words.wait.left(left)}
      </p>
    </div>
  )
}
