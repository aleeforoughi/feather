import * as React from "react"
import { Maximize2, MonitorPlay } from "lucide-react"
import { Button, Dialog, DialogContent, DialogTitle, Icon, cn } from "@aleeforoughi/feather-react"
import { useChat } from "../../context"
import { useLiveFold } from "../../hooks"
import { IconChip } from "../atoms/icon-chip"

export interface LiveCardProps {
  title: React.ReactNode
  /** How many times the live surface moved (TurnState.movement): it opens on movement and folds when it stops. Always open without it. */
  movement?: number
  /** Keep it open (the person is looking, a question waits on it). */
  held?: boolean
  /** What it shows folded: a still of the latest state. */
  still?: React.ReactNode
  /** Under the title (the caption, a stage rail). */
  status?: React.ReactNode
  /** Open the full-screen view; no button without it. */
  onFullscreen?: () => void
  /** The live surface (a LiveWorkspace, a LiveBoard, the host's own). */
  children: React.ReactNode
  className?: string
}

/**
 * The work, live, inside the conversation: a frame that opens when something really moves, shows it as it happens, and folds
 * down to a still once nothing has moved for a while (never on a timer that hides work in progress). Hovering it hints that it
 * opens full screen; the person can open it again by hand at any time.
 */
export function LiveCard({ title, movement, held = false, still, status, onFullscreen, children, className }: LiveCardProps) {
  const { words } = useChat()
  const [hover, setHover] = React.useState(false)
  const { open, openNow } = useLiveFold(movement, held || hover)
  return (
    <section data-slot="chat-live" data-variant={open ? "open" : "folded"} aria-label={typeof title === "string" ? title : undefined} className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-card border border-line-secondary bg-chat-widget", className)}>
      <header data-slot="chat-live-head" data-region="header" className="flex min-w-0 items-center gap-3 inset-header">
        <IconChip icon={MonitorPlay} tone={open ? "live" : "neutral"} />
        <div data-slot="chat-live-titles" className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 data-slot="chat-live-title" className="truncate type-label text-fg-primary">{title}</h3>
          {status}
        </div>
        {onFullscreen ? (
          <Button variant="ghost" size="icon" aria-label={words.live.openFullscreen} onClick={onFullscreen} data-slot="chat-live-fullscreen">
            <Icon icon={Maximize2} size={20} />
          </Button>
        ) : null}
      </header>
      <div data-slot="chat-live-fold" data-folded={open ? undefined : ""} className="chat-fold" inert={!open}>
        <div data-slot="chat-live-stage" className="relative" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
          <div data-slot="chat-live-surface" className="h-(--chat-live-height) w-full">
            {children}
          </div>
          {onFullscreen ? (
            <span data-slot="chat-live-hint" aria-hidden="true" className={cn("pointer-events-none absolute end-3 top-3 rounded-full bg-chat-watch-hint px-3 py-1 type-caption text-chat-watch-hint-ink motion-hover", hover ? "opacity-100" : "opacity-0")}>
              {words.live.fullscreen}
            </span>
          ) : null}
        </div>
      </div>
      {!open ? (
        <button type="button" data-slot="chat-live-still" onClick={openNow} className="hit-area flex min-w-0 items-center gap-3 border-t border-line-secondary px-4 py-3 text-start motion-hover hover:bg-surface-hover">
          {still ? <span data-slot="chat-live-still-picture" className="flex h-12 w-20 shrink-0 overflow-hidden rounded-inset bg-chat-canvas">{still}</span> : null}
          <span data-slot="chat-live-still-text" className="truncate type-body-sm text-fg-secondary">{words.live.paused}</span>
        </button>
      ) : null}
    </section>
  )
}

export interface LiveFullscreenProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Beside the surface on a wide screen (the stage rail, the caption); under it on a narrow one. */
  aside?: React.ReactNode
  children: React.ReactNode
}

/** The live surface full screen, the conversation's state beside it. A dialog: focus stays inside, Escape closes it. */
export function LiveFullscreen({ open, onOpenChange, title, aside, children }: LiveFullscreenProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-variant="fullscreen" className="inset-0 h-dvh max-h-none w-full max-w-none grid-rows-[auto_1fr] rounded-none border-0 p-0 sm:max-w-none">
        <div data-slot="chat-live-full-head" data-region="header" className="flex items-center gap-3 border-b border-line-secondary inset-header pe-16">
          <DialogTitle className="truncate">{title}</DialogTitle>
        </div>
        <div data-slot="chat-live-full-body" className="flex min-h-0 flex-col md:flex-row">
          <div data-slot="chat-live-full-surface" className="relative min-h-0 flex-1">
            {children}
          </div>
          {aside ? (
            <aside data-slot="chat-live-full-aside" data-region="content" className="flex shrink-0 flex-col gap-4 overflow-y-auto border-line-secondary inset-content max-md:border-t md:w-(--chat-rail-width) md:border-s">
              {aside}
            </aside>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
