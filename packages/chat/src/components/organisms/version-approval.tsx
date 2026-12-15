import { BadgeCheck, Check, History, PencilLine } from "lucide-react"
import { Badge, Button, Icon, WhyDisclosure } from "@aleeforoughi/feather-react"
import type { ApprovalRequest } from "../../core/turn"
import { useChat } from "../../context"
import { WidgetActions, WidgetCard } from "../molecules/widget-card"

export type VersionApprovalState = "open" | "approved" | "changes" | "superseded"

export interface VersionApprovalProps {
  request: ApprovalRequest
  state?: VersionApprovalState
  /** The version that replaced this one (state "superseded"). */
  supersededBy?: string
  /** Approve exactly `request.version`; the host must refuse it for any other version. */
  onApprove?: (version: string) => void
  onChanges?: () => void
  className?: string
}

/**
 * The person approves one exact version: what it is, what changed, what approving makes final, a preview of exactly that
 * version and, when it costs something, the price on the Approve button. A newer version replaces the card ("Replaced by
 * v4"), so an old approval can never reach new work. For an IR approval node use Feather's Approval; this one is the chat's
 * version-exact gate (docs/chat.md).
 */
export function VersionApproval({ request, state = "open", supersededBy, onApprove, onChanges, className }: VersionApprovalProps) {
  const { words } = useChat()
  const a = words.approval
  const open = state === "open"
  return (
    <WidgetCard
      icon={BadgeCheck}
      title={open ? a.title : request.subject}
      needs={open}
      data-state={state}
      className={className}
      actions={
        open ? (
          <WidgetActions>
            <Button onClick={() => onApprove?.(request.version)} data-slot="chat-approval-approve" className="w-full">
              <Icon icon={Check} size={16} />
              {a.approve}
              {request.price ? <span data-slot="chat-approval-price" className="tabular-nums">· {request.price}</span> : null}
            </Button>
            <Button variant="secondary" onClick={onChanges} data-slot="chat-approval-changes" className="w-full">
              <Icon icon={PencilLine} size={16} />
              {a.changes}
            </Button>
          </WidgetActions>
        ) : null
      }
    >
      <div data-slot="chat-approval-subject" className="flex flex-wrap items-center gap-2">
        {open ? <span data-slot="chat-approval-name" className="type-body font-medium text-fg-primary">{request.subject}</span> : null}
        <Badge variant={state === "superseded" ? "outline" : "secondary"} data-slot="chat-approval-version">
          {a.version(request.version)}
        </Badge>
        {state === "superseded" ? <Badge variant="outline" data-slot="chat-approval-replaced"><Icon icon={History} size={16} />{a.supersededTag}</Badge> : null}
      </div>
      {request.preview ? (
        <figure data-slot="chat-approval-preview" className="overflow-hidden rounded-control border border-line-secondary bg-chat-media">
          {request.preview.kind === "image" ? (
            <img data-slot="chat-approval-preview-img" src={request.preview.url} alt={request.subject} className="max-h-(--chat-still-max) w-full object-contain" />
          ) : (
            <iframe data-slot="chat-approval-preview-page" src={request.preview.url} title={request.subject} sandbox="" className="aspect-video w-full bg-chat-artboard" />
          )}
        </figure>
      ) : null}
      <p data-slot="chat-approval-summary" className="type-body text-fg-primary">{request.summary}</p>
      {open && request.affects.length ? (
        <div data-slot="chat-approval-affects" className="flex flex-col gap-1">
          <p data-slot="chat-approval-affects-label" className="type-caption text-fg-secondary">{a.affects}</p>
          <ul data-slot="chat-approval-affects-list" className="flex list-disc flex-col gap-1 ps-5 type-body-sm text-fg-primary">
            {request.affects.map((x) => (
              <li key={x} data-slot="chat-approval-affect">{x}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {open ? <p data-slot="chat-approval-exact" className="type-caption text-fg-secondary">{a.exact}</p> : null}
      {open && request.why ? <WhyDisclosure expandable={{ why: request.why }} /> : null}
      {state === "approved" ? (
        <p data-slot="chat-approval-done" className="flex items-center gap-2 type-body-sm text-fg-primary">
          <Icon icon={Check} size={16} className="text-success" />
          {a.approved(request.version)}
        </p>
      ) : null}
      {state === "changes" ? <p data-slot="chat-approval-done" className="type-body-sm text-fg-secondary">{a.changesAsked}</p> : null}
      {state === "superseded" && supersededBy ? <p data-slot="chat-approval-done" className="type-body-sm text-fg-secondary">{a.superseded(supersededBy)}</p> : null}
    </WidgetCard>
  )
}
