import * as React from "react"
import { ArrowUp, Paperclip, Square } from "lucide-react"
import { Button, Icon, cn } from "@aleeforoughi/feather-react"
import { enterAction } from "../../core/message"
import { useChat } from "../../context"
import { useMedia } from "../../hooks"
import { AttachmentTray, type Attachment } from "../molecules/attachment"

export interface ChatComposerProps {
  value: string
  onChange: (value: string) => void
  /** Send the message (with the attachments the host holds). */
  onSend: () => void
  /** The agent is working: Send becomes Stop. */
  running?: boolean
  onStop?: () => void
  attachments?: readonly Attachment[]
  /** The most files a message takes. */
  maxAttachments?: number
  /** The person chose files; no attach button without it. */
  onAttach?: (files: File[]) => void
  onRemoveAttachment?: (id: string) => void
  /** The file types the attach button offers ("image/*,.pdf"). */
  accept?: string
  /** Controls at the start of the bar (a mode switch, a model the host lets the person pick). */
  start?: React.ReactNode
  /** Controls before Send (voice). */
  end?: React.ReactNode
  placeholder?: string
  disabled?: boolean
  className?: string
}

/**
 * Where the person writes: a field that grows to the composer's tallest, the attachments waiting to go, and a bar with the
 * host's own controls and Send (Stop while the agent works). Enter sends and Shift+Enter breaks the line; on a touch-only
 * device Enter breaks the line and the button sends. Files dropped or pasted on it are attached.
 */
export function ChatComposer({ value, onChange, onSend, running = false, onStop, attachments = [], maxAttachments, onAttach, onRemoveAttachment, accept, start, end, placeholder, disabled = false, className }: ChatComposerProps) {
  const { words } = useChat()
  const touchOnly = useMedia("(hover: none) and (pointer: coarse)")
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [over, setOver] = React.useState(false)
  const reading = attachments.some((a) => a.reading)
  const can = !disabled && !reading && (value.trim().length > 0 || attachments.length > 0)
  const full = maxAttachments !== undefined && attachments.length >= maxAttachments
  const take = (list: FileList | null | undefined) => {
    const files = Array.from(list ?? [])
    if (files.length && onAttach && !full) onAttach(maxAttachments ? files.slice(0, maxAttachments - attachments.length) : files)
  }
  const send = () => {
    if (can && !running) onSend()
  }
  return (
    <form
      data-slot="chat-composer"
      data-variant={running ? "running" : over ? "over" : "idle"}
      aria-label={words.composer.label}
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
      onDragOver={(e) => {
        if (!onAttach) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!onAttach) return
        e.preventDefault()
        setOver(false)
        take(e.dataTransfer.files)
      }}
      className={cn("flex w-full flex-col gap-2 rounded-card border bg-surface-base p-3 shadow-1 motion-state", over ? "border-chat-agent" : "border-line-primary focus-within:border-chat-agent", className)}
    >
      <AttachmentTray items={attachments} max={maxAttachments} onRemove={onRemoveAttachment} />
      <textarea
        data-slot="chat-composer-field"
        value={value}
        rows={1}
        disabled={disabled}
        aria-label={words.composer.label}
        placeholder={placeholder ?? words.composer.placeholder}
        onChange={(e) => onChange(e.target.value)}
        onPaste={(e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault()
            take(e.clipboardData.files)
          }
        }}
        onKeyDown={(e) => {
          if (enterAction(e.nativeEvent, touchOnly) === "send") {
            e.preventDefault()
            send()
          }
        }}
        className="field-sizing-content max-h-(--chat-composer-max) min-h-control w-full resize-none rounded-control bg-transparent px-1 type-body text-fg-primary placeholder:text-fg-tertiary disabled:cursor-not-allowed"
      />
      <div data-slot="chat-composer-bar" className="flex items-center gap-2">
        {onAttach ? (
          <>
            <Button type="button" variant="ghost" size="icon" disabled={disabled || full} aria-label={words.composer.attach} onClick={() => fileRef.current?.click()} data-slot="chat-composer-attach">
              <Icon icon={Paperclip} size={20} />
            </Button>
            <input ref={fileRef} type="file" multiple accept={accept} hidden onChange={(e) => (take(e.target.files), (e.target.value = ""))} />
          </>
        ) : null}
        {start}
        <span data-slot="chat-composer-gap" className="flex-1" />
        {end}
        {running ? (
          <Button type="button" variant="secondary" size="icon" aria-label={words.composer.stop} onClick={onStop} data-slot="chat-composer-stop">
            <Icon icon={Square} size={16} />
          </Button>
        ) : (
          <Button type="submit" size="icon" disabled={!can} aria-label={words.composer.send} data-slot="chat-composer-send">
            <Icon icon={ArrowUp} size={20} />
          </Button>
        )}
      </div>
    </form>
  )
}
