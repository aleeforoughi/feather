import type { LucideIcon } from "lucide-react"
import { Icon, cn } from "@aleeforoughi/feather-react"
import type { Choice } from "../../core/turn"
import { useChat } from "../../context"

export type Starter = Choice & { icon?: LucideIcon; hint?: string }

export interface ChatEmptyProps {
  /** Ideas to start with: one tap sends its `send`. */
  starters?: readonly Starter[]
  onPick?: (starter: Starter) => void
  title?: string
  subtitle?: string
  className?: string
}

/** A conversation not begun: a plain invitation, and a few ideas to start with as cards. */
export function ChatEmpty({ starters = [], onPick, title, subtitle, className }: ChatEmptyProps) {
  const { words } = useChat()
  return (
    <section data-slot="chat-empty" data-region="display" className={cn("flex w-full flex-col items-center gap-8 inset-display text-center", className)}>
      <div data-slot="chat-empty-head" className="flex flex-col gap-2">
        <h2 data-slot="chat-empty-title" className="type-title text-fg-primary">{title ?? words.empty.title}</h2>
        <p data-slot="chat-empty-subtitle" className="type-body text-fg-secondary">{subtitle ?? words.empty.subtitle}</p>
      </div>
      {starters.length ? (
        <ul data-slot="chat-empty-starters" aria-label={words.empty.starters} className="grid w-full max-w-(--chat-widget-max) grid-cols-1 gap-2 sm:grid-cols-2">
          {starters.map((s) => (
            <li key={s.send} data-slot="chat-empty-starter-item" className="grid">
              <button type="button" data-slot="chat-empty-starter" onClick={() => onPick?.(s)} className="hit-area flex items-start gap-3 rounded-card border border-line-secondary bg-surface-base p-4 text-start motion-hover hover:bg-surface-hover">
                {s.icon ? <Icon icon={s.icon} size={20} className="text-fg-secondary" /> : null}
                <span data-slot="chat-empty-starter-text" className="flex min-w-0 flex-col gap-1">
                  <span data-slot="chat-empty-starter-label" className="type-label text-fg-primary">{s.label}</span>
                  {s.hint ? <span data-slot="chat-empty-starter-hint" className="type-body-sm text-fg-secondary">{s.hint}</span> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
