import type { LucideIcon } from "lucide-react"
import { Icon, cn } from "@aleeforoughi/feather-react"

export type IconChipTone = "neutral" | "attention" | "live"

const TONE: Record<IconChipTone, string> = {
  neutral: "bg-chat-widget-control text-fg-secondary",
  attention: "bg-chat-agent-soft text-chat-agent",
  live: "bg-chat-agent-soft text-chat-agent",
}

/**
 * A widget's icon in a soft square, at the head of its title row: neutral, or in the agent's colour when the widget waits for
 * the person (attention) or shows work in progress (live).
 */
export function IconChip({ icon, tone = "neutral", className }: { icon: LucideIcon; tone?: IconChipTone; className?: string }) {
  return (
    <span data-slot="chat-icon-chip" data-variant={tone} aria-hidden="true" className={cn("flex size-8 shrink-0 items-center justify-center rounded-control motion-state", TONE[tone], className)}>
      <Icon icon={icon} size={20} />
    </span>
  )
}
