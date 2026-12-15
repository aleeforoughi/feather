import * as React from "react"
import { ArrowUp } from "lucide-react"
import { Button, Icon, Input, cn } from "@aleeforoughi/feather-react"
import { useChat } from "../../context"

export interface OwnAnswerProps {
  /** The person typed their own answer instead of a choice. */
  onSend: (text: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

/** Under a widget's choices: "Or type your own answer", one line with its send button. Enter sends. */
export function OwnAnswer({ onSend, placeholder, disabled = false, className }: OwnAnswerProps) {
  const { words } = useChat()
  const [text, setText] = React.useState("")
  const send = (e?: React.FormEvent) => {
    e?.preventDefault()
    const t = text.trim()
    if (!t) return
    onSend(t)
    setText("")
  }
  return (
    <form data-slot="chat-own-answer" onSubmit={send} className={cn("flex items-center gap-2", className)}>
      <Input
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder ?? words.own.placeholder}
        aria-label={placeholder ?? words.own.placeholder}
        className="flex-1"
      />
      <Button type="submit" size="icon" variant="secondary" disabled={disabled || !text.trim()} aria-label={words.own.send} data-slot="chat-own-answer-send">
        <Icon icon={ArrowUp} size={20} />
      </Button>
    </form>
  )
}
