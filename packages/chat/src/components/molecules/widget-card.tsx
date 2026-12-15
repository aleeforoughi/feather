import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@aleeforoughi/feather-react"
import { actionSpans } from "../../core/message"
import { IconChip, type IconChipTone } from "../atoms/icon-chip"
import { NeedsBadge } from "../atoms/needs-badge"

export interface WidgetCardProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** The icon at the head of the title row. */
  icon?: LucideIcon
  title: React.ReactNode
  /** neutral, or in the agent's colour: attention (it waits for the person) or live (work in progress). */
  tone?: IconChipTone
  /** It waits for the person: "Needs your answer" sits at the end of the title row. */
  needs?: boolean
  /** A line under the title. */
  lead?: React.ReactNode
  /** The answer row, usually WidgetActions. */
  actions?: React.ReactNode
}

/**
 * The one surface every widget in the conversation sits on: a soft card one region deep (the action region's perimeter
 * insets), a title row with its icon chip, an optional "Needs your answer" badge, the body, and the answer row. A widget's
 * own secondary buttons take the widget's control fill (styles.css), so they stand out from the card.
 */
export function WidgetCard({ icon, title, tone = "neutral", needs = false, lead, actions, className, children, ...props }: WidgetCardProps) {
  const titleId = React.useId()
  return (
    <section
      data-slot="chat-widget"
      data-variant={needs ? "needs" : tone}
      data-region="action"
      aria-labelledby={titleId}
      className={cn("flex w-full max-w-(--chat-widget-max) flex-col gap-4 rounded-card bg-chat-widget inset-action text-fg-primary", className)}
      {...props}
    >
      <header data-slot="chat-widget-head" className="flex min-w-0 items-center gap-3">
        {icon ? <IconChip icon={icon} tone={needs ? "attention" : tone} /> : null}
        <h3 id={titleId} data-slot="chat-widget-title" className="min-w-0 flex-1 truncate type-label">
          {title}
        </h3>
        {needs ? <NeedsBadge /> : null}
      </header>
      {lead ? (
        <p data-slot="chat-widget-lead" className="type-body text-fg-secondary">
          {lead}
        </p>
      ) : null}
      {children}
      {actions}
    </section>
  )
}

export interface WidgetActionsProps extends React.ComponentProps<"div"> {
  /** Which child is the main answer: with an odd count it takes a whole row, so the row never leaves a hole. */
  primary?: number
}

/**
 * A widget's answers as a two-column grid: two side by side; three or more fill rows of two, the main answer taking a whole
 * row when the count is odd. One column on a narrow screen. Children are the answer buttons, in order.
 */
export function WidgetActions({ primary = 0, className, children, ...props }: WidgetActionsProps) {
  const items = React.Children.toArray(children).filter(Boolean)
  const spans = actionSpans(items.length, primary)
  return (
    <div data-slot="chat-widget-actions" className={cn("grid grid-cols-1 gap-2 sm:grid-cols-2", className)} {...props}>
      {items.map((child, i) => (
        <div key={i} data-slot="chat-widget-action" data-variant={spans[i] === 2 ? "wide" : "half"} className={cn("grid", spans[i] === 2 && "sm:col-span-2")}>
          {child}
        </div>
      ))}
    </div>
  )
}
