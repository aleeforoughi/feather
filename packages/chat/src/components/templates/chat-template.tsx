import * as React from "react"
import type { Reaction } from "../../core/message"
import type { TurnState } from "../../core/turn"
import { ChatColumn, ChatLayout, ChatRail, type ChatThread } from "../layouts/chat-layout"
import type { Attachment } from "../molecules/attachment"
import { ChatComposer } from "../organisms/chat-composer"
import { ChatEmpty, type Starter } from "../organisms/chat-empty"
import { ChatMessage } from "../organisms/chat-message"
import { ChatTurn, type ChatTurnProps } from "../organisms/chat-turn"

export type ChatEntry = { id: string; from: "person" | "agent"; text: string; attachments?: Attachment[]; reactions?: Reaction[] }

export interface ChatTemplateProps extends Pick<ChatTurnProps, "stageLabel" | "icons" | "options" | "onApprove" | "onChanges" | "onResume" | "onRetry" | "onContinue" | "waitSlot" | "render"> {
  /** The conversations in the rail; no rail without them. */
  threads?: readonly ChatThread[]
  activeThread?: string
  onPickThread?: (id: string) => void
  onNewThread?: () => void
  /** The finished messages, oldest first. */
  messages: readonly ChatEntry[]
  /** The agent's turn in progress (or just ended), after the messages. */
  turn?: TurnState
  /** The live view inside the turn (a LiveCard). */
  live?: React.ReactNode
  /** The work beside the conversation on a wide screen (a LiveWorkspace or LiveBoard, full height). */
  panel?: React.ReactNode
  /** Ideas for an empty conversation. */
  starters?: readonly Starter[]
  /** The person sent a message (typed, a suggestion, an answer). */
  onSend: (text: string, attachments: Attachment[]) => void
  onStop?: () => void
  onAttach?: (files: File[]) => void
  onRemoveAttachment?: (id: string) => void
  attachments?: readonly Attachment[]
  maxAttachments?: number
  onReact?: (message: string, emoji: string) => void
  header?: React.ReactNode
  className?: string
}

/**
 * The whole chat experience in one piece, built only from the parts above it: the rail, the conversation with its turns and
 * widgets, the composer, and the live work beside it. A product passes its data and its handlers; every word, pace, colour
 * and size still comes from the provider and the theme.
 */
export function ChatTemplate({ threads, activeThread, onPickThread, onNewThread, messages, turn, live, panel, starters, onSend, onStop, onAttach, onRemoveAttachment, attachments = [], maxAttachments, onReact, header, className, ...turnProps }: ChatTemplateProps) {
  const [draft, setDraft] = React.useState("")
  const running = Boolean(turn && !turn.end)
  const send = (text: string) => onSend(text, [...attachments])
  return (
    <ChatLayout className={className} rail={threads ? <ChatRail threads={threads} active={activeThread} onPick={onPickThread} onNew={onNewThread} /> : undefined} panel={panel}>
      <ChatColumn
        header={header}
        composer={
          <ChatComposer
            value={draft}
            onChange={setDraft}
            onSend={() => {
              send(draft.trim())
              setDraft("")
            }}
            running={running}
            onStop={onStop}
            attachments={attachments}
            maxAttachments={maxAttachments}
            onAttach={onAttach}
            onRemoveAttachment={onRemoveAttachment}
          />
        }
      >
        {!messages.length && !turn ? <ChatEmpty starters={starters} onPick={(s) => send(s.send)} /> : null}
        {messages.map((m) => (
          <ChatMessage key={m.id} from={m.from} text={m.text} attachments={m.attachments} reactions={m.reactions} onReact={onReact ? (e) => onReact(m.id, e) : undefined} onRerun={m.from === "person" ? () => send(m.text) : undefined} render={turnProps.render} />
        ))}
        {turn ? <ChatTurn turn={turn} live={live} onSend={send} {...turnProps} /> : null}
      </ChatColumn>
    </ChatLayout>
  )
}
