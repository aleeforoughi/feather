import { Check, ScanSearch, Wrench } from "lucide-react"
import { Icon, cn } from "@aleeforoughi/feather-react"
import type { Rect } from "../../core/camera"
import { useChat } from "../../context"

export type CheckIssue = { n: number; label: string; rect: Rect }

export interface CheckOverlayProps {
  /** scanning: a sweep down the frame; found: the issues ringed and numbered; fixing: the agent works through them; holds: all clear. */
  state: "scanning" | "found" | "fixing" | "holds"
  /** In the frame's own pixels, scaled by `k` to the screen. */
  issues?: readonly CheckIssue[]
  /** The frame's scale on screen (the camera's zoom). */
  k?: number
  /** A whole design under review: the sweep is slower. */
  slow?: boolean
  className?: string
}

/**
 * The agent checking its own work where the person can see it: a sweep passes down the frame while it measures, then each
 * thing to fix gets a ring and a number (listed for screen readers), and a pill at the top says where the check stands.
 */
export function CheckOverlay({ state, issues = [], k = 1, slow = false, className }: CheckOverlayProps) {
  const { words } = useChat()
  const pill = state === "scanning" ? words.check.scanning : state === "holds" ? words.check.holds : state === "fixing" ? words.check.fixing : words.check.found(issues.length)
  const icon = state === "scanning" ? ScanSearch : state === "holds" ? Check : Wrench
  return (
    <div data-slot="chat-check" data-variant={state} className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {state === "scanning" ? <span data-slot="chat-check-scan" aria-hidden="true" className={cn("chat-scan", slow && "chat-scan-slow")} /> : null}
      {state === "found" || state === "fixing"
        ? issues.map((i) => (
            <span key={i.n} data-slot="chat-check-ring" aria-hidden="true" className="absolute left-0 top-0 rounded-control border border-chat-agent bg-chat-agent-soft" style={{ transform: `translate(${i.rect.x * k}px, ${i.rect.y * k}px)`, width: i.rect.w * k, height: i.rect.h * k }}>
              <span data-slot="chat-check-marker" className="absolute -top-3 -left-3 flex size-6 items-center justify-center rounded-full bg-chat-agent type-caption font-medium text-chat-agent-ink tabular-nums shadow-1">
                {i.n}
              </span>
            </span>
          ))
        : null}
      <p data-slot="chat-check-pill" role="status" className="absolute start-1/2 top-3 flex -translate-x-1/2 items-center gap-2 rounded-full bg-chat-watch-hint px-3 py-1 type-caption text-chat-watch-hint-ink shadow-1 rtl:translate-x-1/2">
        <Icon icon={icon} size={16} />
        {pill}
      </p>
      {issues.length && (state === "found" || state === "fixing") ? (
        <ol data-slot="chat-check-list" className="sr-only">
          {issues.map((i) => (
            <li key={i.n} data-slot="chat-check-item">{words.check.issue(i.n, i.label)}</li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}
