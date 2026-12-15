import { Check, MessageCircleQuestion } from "lucide-react"
import { Badge, Button, Icon } from "@aleeforoughi/feather-react"
import type { Choice } from "../../core/turn"
import { useChat } from "../../context"
import { OwnAnswer } from "../molecules/own-answer"
import { WidgetActions, WidgetCard } from "../molecules/widget-card"

export interface QuestionCardProps {
  question: string
  /** A line of context above the question. */
  lead?: string
  choices?: readonly Choice[]
  /** The `send` of the choice the agent recommends: it is the main answer and says so. */
  recommended?: string
  /** The person answered (a choice's `send`, or their own words). */
  onAnswer?: (send: string) => void
  /** Already answered: the card shows the answer and asks nothing. */
  answered?: string
  /** Let the person type their own answer under the choices (default on). */
  own?: boolean
  className?: string
}

/**
 * The agent asks one thing it cannot decide alone: one question in plain words, one-tap answers (the recommended one first
 * and widest), and the person's own words below. Once answered it shrinks to the answer, kept in the record.
 */
export function QuestionCard({ question, lead, choices = [], recommended, onAnswer, answered, own = true, className }: QuestionCardProps) {
  const { words } = useChat()
  const ordered = recommended ? [...choices].sort((a, b) => Number(b.send === recommended) - Number(a.send === recommended)) : choices
  if (answered !== undefined) {
    const label = choices.find((c) => c.send === answered)?.label ?? answered
    return (
      <WidgetCard icon={MessageCircleQuestion} title={question} data-state="answered" className={className}>
        <p data-slot="chat-question-answered" className="flex items-center gap-2 type-body-sm text-fg-secondary">
          <Icon icon={Check} size={16} className="text-success" />
          {words.question.answered(label)}
        </p>
      </WidgetCard>
    )
  }
  return (
    <WidgetCard
      icon={MessageCircleQuestion}
      title={words.question.title}
      needs
      lead={lead}
      className={className}
      actions={
        ordered.length ? (
          <WidgetActions primary={0}>
            {ordered.map((c) => (
              <Button key={c.send} variant={c.send === recommended ? "default" : "secondary"} onClick={() => onAnswer?.(c.send)} data-slot="chat-question-choice" className="w-full">
                {c.label}
                {c.send === recommended ? <Badge variant="secondary" data-slot="chat-question-recommended">{words.question.recommended}</Badge> : null}
              </Button>
            ))}
          </WidgetActions>
        ) : null
      }
    >
      <p data-slot="chat-question-text" className="type-body text-fg-primary">
        {question}
      </p>
      {own && onAnswer ? <OwnAnswer onSend={onAnswer} placeholder={ordered.length ? words.question.decide : undefined} className="order-last" /> : null}
    </WidgetCard>
  )
}
