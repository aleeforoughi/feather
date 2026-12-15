import { cn } from "@aleeforoughi/feather-react"
import { useChat } from "../../context"

/**
 * "Needs your answer": the badge of a widget that waits for the person, breathing gently so it is not missed (still under
 * reduced motion). On a phone it is a dot, its words kept for screen readers, so the widget's title in the same row shows whole.
 */
export function NeedsBadge({ label, className }: { label?: string; className?: string }) {
  const { words } = useChat()
  const text = label ?? words.needsYou
  return (
    <span data-slot="chat-needs-badge" title={text} className={cn("ms-auto inline-flex h-6 shrink-0 items-center gap-2 rounded-full bg-chat-agent px-3 type-caption font-medium text-chat-agent-ink motion-loading max-sm:size-3 max-sm:p-0", className)}>
      <span data-slot="chat-needs-badge-dot" aria-hidden="true" className="size-2 rounded-full bg-current max-sm:hidden" />
      <span data-slot="chat-needs-badge-label" className="max-sm:sr-only">{text}</span>
    </span>
  )
}
