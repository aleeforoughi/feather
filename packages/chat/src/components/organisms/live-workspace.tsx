import * as React from "react"
import { Crosshair, Maximize, Minus, Plus } from "lucide-react"
import { Button, Icon, cn } from "@aleeforoughi/feather-react"
import { bounds, fitView, focusView, pinch, zoomAt, zoomPercent, type Point, type Rect, type View } from "../../core/camera"
import { useChat } from "../../context"
import { useMotion, useSize } from "../../hooks"
import { AgentCursor, SelectionFrame } from "../atoms/agent-cursor"

export type Artboard = {
  id: string
  /** Its name above it ("Home · Phone"). */
  label: string
  /** Where it sits on the canvas and its size, in canvas pixels. */
  rect: Rect
  /** What it shows (the host's render: an iframe, a picture, components). */
  content: React.ReactNode
}

export interface LiveWorkspaceProps {
  artboards: readonly Artboard[]
  /** The artboard the agent works on: the camera follows it while following is on. */
  focus?: string
  /** The agent's cursor, in the focused artboard's own pixels; it clicks when `click` changes. */
  cursor?: { at: Point; click?: number; note?: string; quiet?: boolean } | null
  /** What the agent selected, in the focused artboard's own pixels. */
  selection?: Rect | null
  /** Over everything, in the focused artboard's frame (a CheckOverlay). */
  overlay?: React.ReactNode
  /** Zoom limits. */
  minZoom?: number
  maxZoom?: number
  /** Start following the agent (default on). The person's own pan or zoom turns it off; Follow turns it back on. */
  defaultFollow?: boolean
  className?: string
}

/**
 * The live design surface: artboards on a dot-grid canvas under a camera, the agent's cursor and selection on the board it
 * works on. The camera follows the agent (fitting its board) until the person pans or zooms themself (drag, wheel, pinch, or
 * the toolbar); Fit shows everything and Follow hands the camera back. Under reduced motion the camera jumps instead of gliding.
 */
export function LiveWorkspace({ artboards, focus, cursor, selection, overlay, minZoom = 0.05, maxZoom = 4, defaultFollow = true, className }: LiveWorkspaceProps) {
  const { words } = useChat()
  const { reduced } = useMotion("panel")
  const box = React.useRef<HTMLDivElement>(null)
  const size = useSize(box)
  const [view, setView] = React.useState<View>({ x: 0, y: 0, k: 1 })
  const [follow, setFollow] = React.useState(defaultFollow)
  const [gliding, setGliding] = React.useState(false)
  const pointers = React.useRef(new Map<number, Point>())
  const target = artboards.find((a) => a.id === focus)

  const fitAllView = (): View | null => {
    const all = bounds(artboards.map((a) => a.rect))
    return all && size.w ? fitView(all, size, 48, minZoom, Math.min(1, maxZoom)) : null
  }
  const tr = target?.rect
  // While following, the camera is derived from the agent's board (or everything); the person's own view takes over when they move it.
  const followView = follow && size.w ? (tr ? focusView(tr, size, fitView(tr, size, 48, minZoom, Math.min(1, maxZoom)).k) : fitAllView()) : null
  const shown = followView ?? view
  const glide = (follow || gliding) && !reduced

  const takeOver = (v: View) => {
    setFollow(false)
    setGliding(false)
    setView(v)
  }
  const fitAll = () => {
    const v = fitAllView()
    setFollow(false)
    if (!v) return
    setGliding(true)
    setView(v)
  }
  const local = (e: { clientX: number; clientY: number }): Point => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const zoomBy = (factor: number) => takeOver(zoomAt(shown, { x: size.w / 2, y: size.h / 2 }, factor, minZoom, maxZoom))

  const toScreen = (p: Point): Point => ({ x: shown.x + p.x * shown.k, y: shown.y + p.y * shown.k })
  const cursorAt = cursor && tr ? toScreen({ x: tr.x + cursor.at.x, y: tr.y + cursor.at.y }) : null
  const sel = selection && tr ? { ...toScreen({ x: tr.x + selection.x, y: tr.y + selection.y }), w: selection.w * shown.k, h: selection.h * shown.k } : null

  return (
    <div data-slot="chat-workspace" data-variant={follow ? "following" : "free"} className={cn("relative size-full min-h-0 overflow-hidden", className)}>
      <div
        ref={box}
        data-slot="chat-workspace-canvas"
        role="application"
        aria-roledescription="canvas"
        aria-label={target?.label ?? words.live.fit}
        className="absolute inset-0 cursor-grab touch-none select-none chat-dots active:cursor-grabbing"
        style={{ "--chat-dot-x": `${shown.x}px`, "--chat-dot-y": `${shown.y}px`, "--chat-dot-k": shown.k } as React.CSSProperties}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          pointers.current.set(e.pointerId, local(e))
        }}
        onPointerMove={(e) => {
          const before = pointers.current.get(e.pointerId)
          if (!before) return
          const now = local(e)
          if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.entries()]
            const other = a![0] === e.pointerId ? b![1] : a![1]
            takeOver(pinch(shown, before, other, now, other, minZoom, maxZoom))
          } else takeOver({ ...shown, x: shown.x + now.x - before.x, y: shown.y + now.y - before.y })
          pointers.current.set(e.pointerId, now)
        }}
        onPointerUp={(e) => pointers.current.delete(e.pointerId)}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) takeOver(zoomAt(shown, local(e), Math.exp(-e.deltaY / 300), minZoom, maxZoom))
          else takeOver({ ...shown, x: shown.x - e.deltaX, y: shown.y - e.deltaY })
        }}
      >
        <div
          data-slot="chat-workspace-world"
          className={cn("absolute left-0 top-0 origin-top-left", glide && "motion-panel")}
          style={{ transform: `translate(${shown.x}px, ${shown.y}px) scale(${shown.k})` }}
          onTransitionEnd={() => setGliding(false)}
        >
          {artboards.map((a) => (
            <figure key={a.id} data-slot="chat-artboard" data-variant={a.id === focus ? "focus" : "idle"} className="absolute" style={{ left: a.rect.x, top: a.rect.y, width: a.rect.w, height: a.rect.h }}>
              <figcaption data-slot="chat-artboard-label" className={cn("absolute start-0 bottom-full truncate pb-2 type-caption", a.id === focus ? "text-chat-agent" : "text-fg-secondary")} style={{ fontSize: `calc(1em / ${shown.k})`, maxWidth: a.rect.w }}>
                {a.label}
              </figcaption>
              <div data-slot="chat-artboard-frame" className={cn("size-full overflow-hidden bg-chat-artboard shadow-1", a.id === focus && "outline outline-chat-agent")}>
                {a.content}
              </div>
            </figure>
          ))}
        </div>
      </div>
      {tr && overlay ? (
        <div data-slot="chat-workspace-overlay" className="pointer-events-none absolute left-0 top-0" style={{ transform: `translate(${toScreen(tr).x}px, ${toScreen(tr).y}px)`, width: tr.w * shown.k, height: tr.h * shown.k }}>
          {overlay}
        </div>
      ) : null}
      {sel ? <SelectionFrame rect={sel} /> : null}
      <AgentCursor to={cursorAt} click={cursor?.click} note={cursor?.note} quiet={cursor?.quiet} />
      <div data-slot="chat-workspace-toolbar" role="toolbar" aria-label={words.live.zoom(zoomPercent(shown.k))} className="absolute end-3 bottom-3 flex items-center gap-2 rounded-card border border-line-secondary bg-surface-raised p-1 shadow-2">
        <Button variant="ghost" size="icon-sm" aria-label={words.live.zoomOut} onClick={() => zoomBy(1 / 1.25)} data-slot="chat-workspace-zoom-out">
          <Icon icon={Minus} size={16} />
        </Button>
        <span data-slot="chat-workspace-zoom" aria-live="polite" className="min-w-12 text-center type-caption text-fg-secondary tabular-nums">{words.live.zoom(zoomPercent(shown.k))}</span>
        <Button variant="ghost" size="icon-sm" aria-label={words.live.zoomIn} onClick={() => zoomBy(1.25)} data-slot="chat-workspace-zoom-in">
          <Icon icon={Plus} size={16} />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={words.live.fit} onClick={fitAll} data-slot="chat-workspace-fit">
          <Icon icon={Maximize} size={16} />
        </Button>
        <Button variant={follow ? "secondary" : "ghost"} size="icon-sm" aria-label={words.live.follow} aria-pressed={follow} onClick={() => setFollow(true)} data-slot="chat-workspace-follow">
          <Icon icon={Crosshair} size={16} />
        </Button>
      </div>
    </div>
  )
}
