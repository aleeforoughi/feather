import { Button, cn } from "@aleeforoughi/feather-react"
import type { Choice } from "../../core/turn"
import { useChat } from "../../context"

export interface SuggestionChipsProps {
  choices: readonly Choice[]
  /** The person picked one: send its `send` as their message. */
  onPick: (choice: Choice) => void
  disabled?: boolean
  /** The group's name for screen readers ("Next steps" by default). */
  label?: string
  className?: string
}

/** What the person might say next, as one-tap answers under the agent's reply. They wrap; each is a full 44px target. */
export function SuggestionChips({ choices, onPick, disabled = false, label, className }: SuggestionChipsProps) {
  const { words } = useChat()
  if (!choices.length) return null
  return (
    <div role="group" aria-label={label ?? words.suggest.label} data-slot="chat-suggestions" className={cn("flex flex-wrap gap-2", className)}>
      {choices.map((c) => (
        <Button key={c.send} variant="outline" disabled={disabled} onClick={() => onPick(c)} data-slot="chat-suggestion" className="rounded-full">
          {c.label}
        </Button>
      ))}
    </div>
  )
}
