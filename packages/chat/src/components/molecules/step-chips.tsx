import { cn } from "@aleeforoughi/feather-react"
import type { StepState } from "../../core/board"
import { useChat } from "../../context"
import { StateMark } from "../atoms/state-mark"

export interface StepChipsProps {
  steps: readonly { key: string; label: string; state: StepState }[]
  className?: string
}

/** An item's own making, step by step, as small chips on its card: each with its state mark, its state named for screen readers. */
export function StepChips({ steps, className }: StepChipsProps) {
  const { words } = useChat()
  if (!steps.length) return null
  return (
    <ul data-slot="chat-step-chips" className={cn("flex flex-wrap gap-1", className)}>
      {steps.map((s) => (
        <li key={s.key} data-slot="chat-step-chip" data-variant={s.state} className={cn("inline-flex h-6 items-center gap-1 rounded-full bg-chat-node-inset px-2 type-caption", s.state === "active" ? "text-fg-primary" : "text-fg-secondary")}>
          <StateMark state={s.state} />
          <span data-slot="chat-step-chip-label">{s.label}</span>
          <span data-slot="chat-step-chip-state" className="sr-only">{words.board.states[s.state]}</span>
        </li>
      ))}
    </ul>
  )
}
