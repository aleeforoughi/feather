import * as React from "react"
import { ChevronDown } from "lucide-react"
import { Icon, cn } from "@aleeforoughi/feather-react"
import type { Reaction } from "../../core/message"
import { splitReply } from "../../core/turn"
import { useChat } from "../../context"
import { AttachmentCard, type Attachment } from "../molecules/attachment"
import { MessageActions } from "../molecules/message-actions"
import { MessageReactions } from "../molecules/message-reactions"
import { TypeOut } from "../molecules/type-out"

export interface ChatMessageProps {
  from: "person" | "agent"
  /** The words. An agent's reply may lead with one to three sentences, then a `---` line and the details (they fold). */
  text: string
  /** Type the reply out (a new one); false shows it whole (history). Agent only. */
  animate?: boolean
  attachments?: readonly Attachment[]
  reactions?: readonly Reaction[]
  onReact?: (emoji: string) => void
  /** The person's own message: send it again. */
  onRerun?: () => void
  /** Render the words yourself (markdown); plain text with line breaks otherwise. Not typed out when given. */
  render?: (text: string) => React.ReactNode
  /** Under the message: the turn's record, a widget, suggestions. */
  children?: React.ReactNode
  /** Hide Copy (and Send again). */
  actions?: boolean
  className?: string
}

/**
 * One message. The person's sits in a bubble at the end of the column; the agent's is plain text at full measure, leading
 * with the answer: anything after a `---` line folds under "Details", so the person reads the result first.
 */
export function ChatMessage({ from, text, animate = false, attachments, reactions, onReact, onRerun, render, children, actions = true, className }: ChatMessageProps) {
  const { words } = useChat()
  const [open, setOpen] = React.useState(false)
  const id = React.useId()
  const agent = from === "agent"
  const { lead, details } = agent ? splitReply(text) : { lead: text, details: "" }
  const body = (t: string, typed: boolean) => (render ? render(t) : typed ? <TypeOut text={t} animate /> : <span data-slot="chat-message-plain" className="whitespace-pre-wrap">{t}</span>)
  return (
    <article data-slot="chat-message" data-variant={from} className={cn("group/message flex min-w-0 flex-col gap-2", agent ? "items-stretch" : "items-end", className)}>
      {attachments?.length ? (
        <ul data-slot="chat-message-attachments" className={cn("flex flex-wrap gap-2", !agent && "justify-end")}>
          {attachments.map((a) => (
            <li key={a.id} data-slot="chat-message-attachment">
              <AttachmentCard item={a} />
            </li>
          ))}
        </ul>
      ) : null}
      {text ? (
        <div data-slot="chat-message-body" className={cn("type-body text-fg-primary", agent ? "min-w-0" : "max-w-(--chat-widget-max) rounded-card bg-chat-bubble px-4 py-3")}>
          {body(lead, agent && animate)}
        </div>
      ) : null}
      {details ? (
        <div data-slot="chat-message-details" className="flex flex-col gap-2">
          <button type="button" data-slot="chat-message-details-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="hit-area inline-flex h-control w-fit items-center gap-2 rounded-control type-body-sm text-fg-secondary motion-hover hover:text-fg-primary">
            {words.details}
            <Icon icon={ChevronDown} size={16} className={cn("motion-state", open && "rotate-180")} />
          </button>
          <div id={id} data-slot="chat-message-details-fold" data-folded={open ? undefined : ""} className="chat-fold" inert={!open}>
            <div data-slot="chat-message-details-body" className="type-body text-fg-primary">
              {body(details, false)}
            </div>
          </div>
        </div>
      ) : null}
      {children}
      {reactions?.length || (actions && text) ? (
        <div data-slot="chat-message-foot" className={cn("flex flex-wrap items-center gap-2", !agent && "justify-end")}>
          <MessageReactions reactions={reactions} onToggle={onReact} />
          {actions && text ? <MessageActions text={text} onRerun={agent ? undefined : onRerun} className="opacity-100 motion-hover pointer-fine:opacity-0 pointer-fine:group-hover/message:opacity-100 pointer-fine:group-focus-within/message:opacity-100" /> : null}
        </div>
      ) : null}
    </article>
  )
}
