import { cn } from "@aleeforoughi/feather-react"
import type { StepState } from "../../core/board"
import { useChat } from "../../context"
import { StateMark } from "../atoms/state-mark"

export type RailStage = { id: string; label: string; state: StepState }

export interface StageRailProps {
  stages: readonly RailStage[]
  /** Read top to bottom (beside a live view) or start to end (over it). */
  orientation?: "vertical" | "horizontal"
  className?: string
}

/** The stages of a piece of work and where each stands, as a quiet list of marks and names; the current one is announced. */
export function StageRail({ stages, orientation = "vertical", className }: StageRailProps) {
  const { words } = useChat()
  return (
    <ol data-slot="chat-stage-rail" data-variant={orientation} className={cn("flex gap-3", orientation === "vertical" ? "flex-col" : "flex-wrap items-center", className)}>
      {stages.map((s) => (
        <li key={s.id} data-slot="chat-stage" data-variant={s.state} aria-current={s.state === "active" ? "step" : undefined} className="flex min-w-0 items-center gap-2">
          <StateMark state={s.state} />
          <span data-slot="chat-stage-label" className={cn("truncate type-body-sm", s.state === "active" ? "font-medium text-fg-primary" : "text-fg-secondary")}>
            {s.label}
          </span>
          <span data-slot="chat-stage-state" className="sr-only">{words.board.states[s.state]}</span>
        </li>
      ))}
    </ol>
  )
}
