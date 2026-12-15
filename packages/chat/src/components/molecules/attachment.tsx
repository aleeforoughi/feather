import { FileText, Film, Image as ImageIcon, Music, X } from "lucide-react"
import { Button, Icon, cn } from "@aleeforoughi/feather-react"
import { useChat } from "../../context"
import { GeneratingGlow } from "../atoms/generating-glow"

export type AttachmentKind = "image" | "video" | "audio" | "file"

export type Attachment = {
  id: string
  name: string
  kind: AttachmentKind
  /** A small picture of it (images, video posters). */
  thumb?: string
  /** "2.4 MB", in the host's words. */
  size?: string
  /** Still being read or uploaded. */
  reading?: boolean
}

const KIND_ICON = { image: ImageIcon, video: Film, audio: Music, file: FileText } as const

export interface AttachmentCardProps {
  item: Attachment
  /** A remove button on the card (in the composer); none in a sent message. */
  onRemove?: (id: string) => void
  className?: string
}

/** A file the person attached: its picture or kind icon, its name and size; it glows while being read. */
export function AttachmentCard({ item, onRemove, className }: AttachmentCardProps) {
  const { words } = useChat()
  return (
    <div data-slot="chat-attachment" data-variant={item.reading ? "reading" : item.kind} className={cn("relative flex w-(--chat-attachment-width) min-w-0 items-center gap-3 overflow-hidden rounded-card border border-line-secondary bg-surface-base p-2", className)}>
      {item.reading ? <GeneratingGlow /> : null}
      <span data-slot="chat-attachment-thumb" className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-inset bg-surface-subtle text-fg-secondary">
        {item.thumb ? <img data-slot="chat-attachment-img" src={item.thumb} alt="" className="size-full object-cover" /> : <Icon icon={KIND_ICON[item.kind]} size={20} />}
      </span>
      <span data-slot="chat-attachment-text" className="flex min-w-0 flex-1 flex-col">
        <span data-slot="chat-attachment-name" className="truncate type-body-sm text-fg-primary">{item.name}</span>
        <span data-slot="chat-attachment-size" className="truncate type-caption text-fg-secondary">
          {item.reading ? words.composer.reading : item.size}
        </span>
      </span>
      {onRemove ? (
        <Button variant="ghost" size="icon-sm" aria-label={words.composer.remove(item.name)} onClick={() => onRemove(item.id)} data-slot="chat-attachment-remove">
          <Icon icon={X} size={16} />
        </Button>
      ) : null}
    </div>
  )
}

export interface AttachmentTrayProps {
  items: readonly Attachment[]
  /** The most files a message takes: the tray says "2 of 5 files". */
  max?: number
  onRemove?: (id: string) => void
  className?: string
}

/** The files waiting to go with the next message, in one row that scrolls sideways. */
export function AttachmentTray({ items, max, onRemove, className }: AttachmentTrayProps) {
  const { words } = useChat()
  if (!items.length) return null
  return (
    <div data-slot="chat-attachment-tray" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <ul data-slot="chat-attachment-list" className="flex gap-2 overflow-x-auto pb-1">
        {items.map((a) => (
          <li key={a.id} data-slot="chat-attachment-item" className="shrink-0">
            <AttachmentCard item={a} onRemove={onRemove} />
          </li>
        ))}
      </ul>
      {max ? <p data-slot="chat-attachment-count" className="type-caption text-fg-secondary tabular-nums">{words.composer.count(items.length, max)}</p> : null}
    </div>
  )
}
