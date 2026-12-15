import { cn } from "@aleeforoughi/feather-react"
import { clockText } from "../../core/wait"
import { useChat } from "../../context"
import { useElapsed, useTyped } from "../../hooks"

export interface LiveCaptionProps {
  /** What the agent is doing right now, in plain words ("Choosing the colours"). */
  text?: string
  /** Grows with each new line (TurnState.caption.seq): a new line types in and restarts the clock. */
  seq?: number
  /** The line before it, shown small as "Just did: …". */
  prev?: string
  /** The step is still running: the light passes through the words and the clock counts. */
  running?: boolean
  className?: string
}

/**
 * One line that says what the agent does right now, so the person is never left watching a silent screen: it types in, a
 * light passes through it while the step runs, the line before it stays small underneath, and after a while on one step it
 * says so honestly ("Still on it · 0:42"). Announced politely to screen readers, once per line.
 */
export function LiveCaption({ text, seq = 0, prev, running = true, className }: LiveCaptionProps) {
  const { words, timing } = useChat()
  const line = text ?? ""
  const n = useTyped(line, { cps: timing.captionCps })
  const elapsed = useElapsed(seq)
  if (!line) return null
  const typed = n >= line.length
  const still = running && elapsed >= timing.stillAfterS
  return (
    <div data-slot="chat-caption" data-variant={running ? "running" : "done"} className={cn("flex min-w-0 flex-col gap-1", className)}>
      <p data-slot="chat-caption-line" aria-live="polite" className="min-w-0 type-body font-medium text-chat-caption-ink">
        <span data-slot="chat-caption-sr" className="sr-only">{line}</span>
        <span data-slot="chat-caption-text" aria-hidden="true" className={cn(running && typed && "chat-glint")}>
          {line.slice(0, n)}
        </span>
      </p>
      {still ? (
        <p data-slot="chat-caption-still" className="type-caption text-fg-secondary tabular-nums">
          {words.stillOn(clockText(elapsed))}
        </p>
      ) : prev ? (
        <p data-slot="chat-caption-prev" className="truncate type-caption text-fg-secondary">
          {words.justDid(prev)}
        </p>
      ) : null}
    </div>
  )
}
