import { cn } from "@aleeforoughi/feather-react"
import { percentText } from "../../core/wait"

/**
 * A percentage that is seen moving: always two decimals, tabular figures, so 86.56% never jumps in width. `done` shows 100%.
 * The number is the host's honest estimate (core/wait), never a promise.
 */
export function HonestPercent({ value, done = false, className }: { value: number; done?: boolean; className?: string }) {
  return (
    <span data-slot="chat-percent" data-variant={done ? "done" : "running"} className={cn("tabular-nums", className)}>
      {done ? "100%" : percentText(value)}
    </span>
  )
}
