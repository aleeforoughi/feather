import { cn } from "@aleeforoughi/feather-react"
import { groupReactions, type Reaction } from "../../core/message"
import { useChat } from "../../context"

export interface MessageReactionsProps {
  reactions?: readonly Reaction[]
  /** The person tapped a reaction (theirs toggles; core/message toggleReaction does it). */
  onToggle?: (emoji: string) => void
  className?: string
}

/** Reactions on a message, one pill per emoji: pressed when it is the person's own, named for screen readers by who gave it. */
export function MessageReactions({ reactions, onToggle, className }: MessageReactionsProps) {
  const { words } = useChat()
  const groups = groupReactions(reactions)
  if (!groups.length) return null
  return (
    <div role="group" aria-label={words.message.reactions} data-slot="chat-reactions" className={cn("flex flex-wrap gap-1", className)}>
      {groups.map((g) => {
        const who = [g.person ? words.message.you : null, g.agent ? words.agent : null].filter(Boolean).join(words.message.and)
        return (
          <button
            key={g.emoji}
            type="button"
            data-slot="chat-reaction"
            data-variant={g.person ? "mine" : "theirs"}
            aria-pressed={g.person}
            aria-label={words.message.from(g.emoji, who)}
            disabled={!onToggle}
            onClick={() => onToggle?.(g.emoji)}
            className={cn(
              "hit-area inline-flex h-6 min-w-10 items-center justify-center gap-1 rounded-full border px-2 type-caption motion-hover disabled:cursor-default",
              g.person ? "border-chat-agent bg-chat-agent-soft text-fg-primary" : "border-line-secondary bg-surface-base text-fg-secondary enabled:hover:bg-surface-hover"
            )}
          >
            <span data-slot="chat-reaction-emoji" aria-hidden="true">{g.emoji}</span>
            {g.person && g.agent ? <span data-slot="chat-reaction-count" aria-hidden="true" className="tabular-nums">2</span> : null}
          </button>
        )
      })}
    </div>
  )
}
