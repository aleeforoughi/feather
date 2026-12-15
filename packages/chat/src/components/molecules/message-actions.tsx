import * as React from "react"
import { Check, Copy, RotateCcw } from "lucide-react"
import { Button, Icon, Tooltip, TooltipContent, TooltipTrigger, cn } from "@aleeforoughi/feather-react"
import { useChat } from "../../context"

export interface MessageActionsProps {
  /** The text Copy puts on the clipboard. */
  text: string
  /** Send the person's message again; no button without it. */
  onRerun?: () => void
  className?: string
}

/** Under a message: Copy (it says Copied for a moment) and, for the person's own message, Send again. Quiet until hovered; each says what it does in a tooltip. */
export function MessageActions({ text, onRerun, className }: MessageActionsProps) {
  const { words, timing } = useChat()
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), timing.copiedMs)
    return () => window.clearTimeout(id)
  }, [copied, timing.copiedMs])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  const copyLabel = copied ? words.message.copied : words.message.copy
  return (
    <div data-slot="chat-message-actions" className={cn("flex items-center gap-2", className)}>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label={copyLabel} onClick={copy} data-slot="chat-message-copy" data-variant={copied ? "copied" : "idle"} />
          }
        >
          <Icon icon={copied ? Check : Copy} size={16} />
        </TooltipTrigger>
        <TooltipContent>{copyLabel}</TooltipContent>
      </Tooltip>
      {onRerun ? (
        <Tooltip>
          <TooltipTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label={words.message.rerun} onClick={onRerun} data-slot="chat-message-rerun" />}
          >
            <Icon icon={RotateCcw} size={16} />
          </TooltipTrigger>
          <TooltipContent>{words.message.rerun}</TooltipContent>
        </Tooltip>
      ) : null}
      <span data-slot="chat-message-copied" aria-live="polite" className="sr-only">
        {copied ? words.message.copied : ""}
      </span>
    </div>
  )
}
