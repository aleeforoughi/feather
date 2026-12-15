import { CircleAlert, CirclePause, Play, RotateCcw } from "lucide-react"
import { Button, Icon } from "@aleeforoughi/feather-react"
import { useChat } from "../../context"
import { WidgetActions, WidgetCard } from "../molecules/widget-card"

export interface StopCardProps {
  /** Where it stopped, in plain words. */
  text: string
  /** Carry on from where it stopped; no button without it. */
  onResume?: () => void
  className?: string
}

/** The turn stopped before the end (the person stopped it, or a limit): never a silent stop. Says where, and offers to carry on. */
export function StopCard({ text, onResume, className }: StopCardProps) {
  const { words } = useChat()
  return (
    <WidgetCard
      icon={CirclePause}
      title={words.stop.title}
      data-state="stopped"
      className={className}
      actions={
        onResume ? (
          <WidgetActions>
            <Button onClick={onResume} data-slot="chat-stop-resume" className="w-full">
              <Icon icon={Play} size={16} />
              {words.stop.carryOn}
            </Button>
          </WidgetActions>
        ) : null
      }
    >
      <p data-slot="chat-stop-text" className="type-body text-fg-primary">{text}</p>
    </WidgetCard>
  )
}

export interface FailedCardProps {
  /** A plain line instead of the default ("I couldn't finish that one."). Never an error code. */
  text?: string
  onRetry?: () => void
  className?: string
}

/** The turn failed: a plain sentence and Try again. The error itself stays in the record for the host, not in front of the person. */
export function FailedCard({ text, onRetry, className }: FailedCardProps) {
  const { words } = useChat()
  return (
    <WidgetCard
      icon={CircleAlert}
      title={text ?? words.stop.failed}
      data-state="failed"
      className={className}
      actions={
        onRetry ? (
          <WidgetActions>
            <Button variant="secondary" onClick={onRetry} data-slot="chat-failed-retry" className="w-full">
              <Icon icon={RotateCcw} size={16} />
              {words.stop.tryAgain}
            </Button>
          </WidgetActions>
        ) : null
      }
    />
  )
}
