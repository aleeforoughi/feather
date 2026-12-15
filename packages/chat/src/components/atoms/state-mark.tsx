import { cn } from "@aleeforoughi/feather-react"
import type { StepState } from "../../core/board"

const COLOR: Record<StepState, string> = {
  done: "bg-chat-state-done",
  active: "bg-chat-state-active motion-loading",
  pending: "bg-chat-state-pending",
  blocked: "bg-chat-state-blocked",
  skip: "border border-chat-state-skip",
}

/** Where a step stands, as a small mark: done, active (breathing), pending, blocked, or skipped (hollow). Decorative: its words say it. */
export function StateMark({ state, className }: { state: StepState; className?: string }) {
  return <span data-slot="chat-state-mark" data-variant={state} aria-hidden="true" className={cn("inline-block size-2 shrink-0 rounded-full", COLOR[state], className)} />
}
