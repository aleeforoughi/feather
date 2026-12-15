import { cn } from "@aleeforoughi/feather-react"
import { useChat } from "../../context"
import { useTyped } from "../../hooks"

export interface TypeOutProps {
  text: string
  /** Type it out (a new reply); false shows it whole (history, a reload). */
  animate?: boolean
  /** Characters a second; the provider's caption pace by default. */
  cps?: number
  /** At most this long for the whole text; the provider's reply limit by default. */
  maxMs?: number
  /** Draw the caret while it types. */
  caret?: boolean
  className?: string
}

/**
 * Words typed out at a reading pace, with a caret while they type: the reply arriving, never all at once. Screen readers get
 * the whole text once (the typed part is hidden from them). Whole at once under reduced motion.
 */
export function TypeOut({ text, animate = true, cps, maxMs, caret = true, className }: TypeOutProps) {
  const { timing } = useChat()
  const n = useTyped(text, { animate, cps: cps ?? timing.captionCps, maxMs: maxMs ?? timing.replyMaxMs })
  const typing = n < text.length
  return (
    <span data-slot="chat-type-out" data-variant={typing ? "typing" : "done"} className={cn("whitespace-pre-wrap", className)}>
      <span data-slot="chat-type-out-sr" className="sr-only">{text}</span>
      <span data-slot="chat-type-out-shown" aria-hidden="true">
        {text.slice(0, n)}
        {typing && caret ? <span data-slot="chat-type-out-caret" className="ms-1 inline-block h-4 w-1 bg-chat-caption-ink align-middle chat-caret" /> : null}
      </span>
    </span>
  )
}
