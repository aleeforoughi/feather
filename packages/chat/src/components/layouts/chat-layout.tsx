import * as React from "react"
import { PanelLeft, Plus } from "lucide-react"
import { Button, Icon, Sheet, SheetContent, SheetTitle, cn } from "@aleeforoughi/feather-react"
import { secondsSince } from "../../core/message"
import { useChat } from "../../context"
import { useMedia, useNow } from "../../hooks"

export type ChatThread = { id: string; title: string; /** Epoch ms or an ISO date. */ at?: number | string; /** The agent is working in it. */ busy?: boolean }

export interface ChatRailProps {
  threads: readonly ChatThread[]
  active?: string
  onPick?: (id: string) => void
  onNew?: () => void
  /** Above the list (the product's mark). */
  head?: React.ReactNode
  /** Under the list (the account). */
  foot?: React.ReactNode
  className?: string
}

/** The conversations: New, then each thread with how long ago it moved, the one open marked, the busy ones breathing. */
export function ChatRail({ threads, active, onPick, onNew, head, foot, className }: ChatRailProps) {
  const { words } = useChat()
  const now = useNow(60000)
  return (
    <nav data-slot="chat-rail" aria-label={words.rail.label} className={cn("flex size-full min-h-0 flex-col gap-2 bg-chat-rail p-3", className)}>
      {head}
      {onNew ? (
        <Button variant="secondary" onClick={onNew} data-slot="chat-rail-new" className="w-full justify-start">
          <Icon icon={Plus} size={16} />
          {words.rail.newChat}
        </Button>
      ) : null}
      <ul data-slot="chat-rail-list" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto py-1 scrollbar-quiet">
        {threads.map((t) => (
          <li key={t.id} data-slot="chat-rail-item">
            <button
              type="button"
              data-slot="chat-rail-thread"
              data-variant={t.id === active ? "active" : "idle"}
              aria-current={t.id === active ? "page" : undefined}
              onClick={() => onPick?.(t.id)}
              className={cn("hit-area flex w-full min-w-0 items-center gap-2 rounded-control px-3 py-2 text-start motion-hover", t.id === active ? "bg-surface-selected text-fg-primary" : "text-fg-secondary hover:bg-surface-hover")}
            >
              {t.busy ? <span data-slot="chat-rail-busy" aria-label={words.working} className="size-2 shrink-0 rounded-full bg-chat-agent motion-loading" /> : null}
              <span data-slot="chat-rail-title" className="min-w-0 flex-1 truncate type-body-sm">{t.title}</span>
              {t.at !== undefined ? <span data-slot="chat-rail-ago" className="shrink-0 type-caption text-fg-secondary">{words.ago(secondsSince(t.at, now))}</span> : null}
            </button>
          </li>
        ))}
      </ul>
      {foot}
    </nav>
  )
}

export interface ChatColumnProps {
  /** The conversation (messages, turns). */
  children: React.ReactNode
  /** Docked at the bottom, always in reach (a ChatComposer). */
  composer?: React.ReactNode
  /** Over the conversation (the title, the host's controls). */
  header?: React.ReactNode
  /** Keep the newest message in view while the person has not scrolled up. */
  stickToEnd?: boolean
  className?: string
}

/** The conversation at a reading measure, newest at the bottom and kept in view, with the composer docked under it. */
export function ChatColumn({ children, composer, header, stickToEnd = true, className }: ChatColumnProps) {
  const scroller = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const pinned = React.useRef(true)
  React.useEffect(() => {
    const el = scroller.current
    const body = content.current
    if (!el || !body || !stickToEnd) return
    const ro = new ResizeObserver(() => {
      if (pinned.current) el.scrollTop = el.scrollHeight
    })
    ro.observe(body)
    return () => ro.disconnect()
  }, [stickToEnd])
  return (
    <div data-slot="chat-column" className={cn("flex size-full min-h-0 min-w-0 flex-col bg-chat-column", className)}>
      {header ? <header data-slot="chat-column-header" data-region="header" className="flex shrink-0 items-center gap-3 border-b border-line-secondary inset-header">{header}</header> : null}
      <div
        ref={scroller}
        data-slot="chat-column-scroll"
        className="min-h-0 flex-1 overflow-y-auto scrollbar-quiet"
        onScroll={(e) => {
          const el = e.currentTarget
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
        }}
      >
        <div ref={content} data-slot="chat-column-body" role="log" aria-live="off" className="mx-auto flex w-full max-w-(--chat-column-max) flex-col gap-8 px-4 py-8">
          {children}
        </div>
      </div>
      {composer ? <div data-slot="chat-column-dock" className="mx-auto w-full max-w-(--chat-column-max) shrink-0 px-4 pb-4">{composer}</div> : null}
    </div>
  )
}

export interface ChatLayoutProps {
  /** The conversations (a ChatRail): beside the column on a wide screen, in a drawer on a narrow one. */
  rail?: React.ReactNode
  /** The work beside the conversation (a live view, full height) on a wide screen; under the column's flow on a narrow one. */
  panel?: React.ReactNode
  /** The column (a ChatColumn). */
  children: React.ReactNode
  /** The drawer's title for screen readers. */
  railLabel?: string
  className?: string
}

/**
 * The chat's page: the rail, the conversation and the work panel side by side on a wide screen. On a phone the rail becomes a
 * drawer opened from the corner, the panel steps aside, and on a touch screen everything takes the spacious density so every
 * target is easy to hit (Feather's density, not new sizes).
 */
export function ChatLayout({ rail, panel, children, railLabel, className }: ChatLayoutProps) {
  const { words } = useChat()
  const wide = useMedia("(min-width: 64rem)")
  const touch = useMedia("(hover: none) and (pointer: coarse)")
  const [drawer, setDrawer] = React.useState(false)
  return (
    <div data-slot="chat-layout" data-variant={wide ? "wide" : "narrow"} data-density={touch ? "spacious" : undefined} className={cn("relative flex size-full min-h-0 bg-chat-column", className)}>
      {rail && wide ? <div data-slot="chat-layout-rail" className="w-(--chat-rail-width) shrink-0 border-e border-line-secondary">{rail}</div> : null}
      {rail && !wide ? (
        <>
          <Button variant="ghost" size="icon" aria-label={words.rail.open} onClick={() => setDrawer(true)} data-slot="chat-layout-rail-open" className="absolute start-2 top-2 z-layer-raised">
            <Icon icon={PanelLeft} size={20} />
          </Button>
          <Sheet open={drawer} onOpenChange={setDrawer}>
            <SheetContent side="left" data-slot="chat-layout-drawer" className="p-0 data-[side=left]:w-(--chat-rail-width)">
              <SheetTitle className="sr-only">{railLabel ?? words.rail.label}</SheetTitle>
              <div data-slot="chat-layout-drawer-body" className="size-full" onClick={(e) => (e.target as HTMLElement).closest("[data-slot=chat-rail-thread]") && setDrawer(false)}>
                {rail}
              </div>
            </SheetContent>
          </Sheet>
        </>
      ) : null}
      <main data-slot="chat-layout-main" className="flex min-h-0 min-w-0 flex-1 flex-col">
        {children}
      </main>
      {panel && wide ? <aside data-slot="chat-layout-panel" className="flex w-(--chat-panel-width) shrink-0 flex-col border-s border-line-secondary xl:w-1/2">{panel}</aside> : null}
    </div>
  )
}
