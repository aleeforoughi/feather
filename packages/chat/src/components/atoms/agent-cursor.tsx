import * as React from "react"
import { cn, themeMotion } from "@aleeforoughi/feather-react"
import { cursorPath, travelMs, type Point, type Rect } from "../../core/camera"
import { useChat } from "../../context"
import { useMotion } from "../../hooks"

/**
 * The agent's selection around what it works on: a thin outline in the agent's colour with four square handles, drawn at
 * screen size (never scaled with the camera), so it stays crisp. `leaving` fades it out as the agent moves on.
 */
export function SelectionFrame({ rect, leaving = false, className }: { rect: Rect; leaving?: boolean; className?: string }) {
  return (
    <span
      data-slot="chat-selection"
      data-variant={leaving ? "leaving" : "held"}
      aria-hidden="true"
      className={cn("pointer-events-none absolute left-0 top-0 border border-chat-agent bg-chat-agent-soft motion-state", leaving ? "opacity-0" : "opacity-100", className)}
      style={{ width: rect.w, height: rect.h, transform: `translate(${rect.x}px, ${rect.y}px)` }}
    >
      {(["left-0 top-0", "right-0 top-0", "left-0 bottom-0", "right-0 bottom-0"] as const).map((at) => (
        <span key={at} data-slot="chat-selection-handle" className={cn("absolute size-2 border border-chat-agent bg-chat-cursor-fill", at)} style={{ translate: `${at.startsWith("left") ? "-50%" : "50%"} ${at.endsWith("top-0") ? "-50%" : "50%"}` }} />
      ))}
    </span>
  )
}

/** The agent's click: a ring that grows and fades once at a point. Keyed by the caller so each click plays once. */
export function ClickRipple({ at, className }: { at: Point; className?: string }) {
  return (
    <span data-slot="chat-ripple" aria-hidden="true" className={cn("pointer-events-none absolute left-0 top-0", className)} style={{ transform: `translate(${at.x}px, ${at.y}px)` }}>
      <span data-slot="chat-ripple-ring" className="absolute block size-10 rounded-full border border-chat-agent chat-ripple" />
    </span>
  )
}

export interface AgentCursorProps {
  /** Where it goes, in the overlay's pixels; null hides it. */
  to: Point | null
  /** Changes on every real event: on arrival the cursor clicks (a ring). Unchanged while it only drifts. */
  click?: number
  /** Looking, not working: slower glides and no click. */
  quiet?: boolean
  /** The name on its tag (the agent's, by default). */
  label?: string
  /** What it is doing there, after its name ("Drawing the header"). */
  note?: string
  className?: string
}

/**
 * The agent's cursor, like a collaborator's in a design tool: a pointer with an outline that reads on any ground, and a name
 * tag in the agent's colour. It moves on a slightly curved, eased path to where the latest real event points (the theme's
 * curve; the travel scales with the distance and the brand's pace) and clicks on arrival. It never runs ahead of real work.
 * Under reduced motion it moves at once and never clicks.
 */
export function AgentCursor({ to, click, quiet = false, label, note, className }: AgentCursorProps) {
  const { words } = useChat()
  const { reduced } = useMotion("page")
  const el = React.useRef<HTMLDivElement>(null)
  const at = React.useRef<Point | null>(null)
  const bend = React.useRef<1 | -1>(1)
  const [ring, setRing] = React.useState<{ n: number; p: Point } | null>(null)
  const tx = to?.x
  const ty = to?.y

  React.useEffect(() => {
    const node = el.current
    if (!node || tx === undefined || ty === undefined) return
    const target = { x: tx, y: ty }
    const from = at.current ?? { x: tx - 40, y: ty + 32 }
    at.current = target
    const end = `translate(${tx}px, ${ty}px)`
    if (reduced || typeof node.animate !== "function") {
      node.style.transform = end
      return
    }
    bend.current = bend.current === 1 ? -1 : 1
    const { duration, ease } = themeMotion("page")
    const ms = travelMs(Math.hypot(tx - from.x, ty - from.y), duration * 1000) * (quiet ? 1.6 : 1)
    const frames = cursorPath(from, target, bend.current).map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` }))
    node.style.transform = end
    const move = node.animate(frames, { duration: ms, easing: `cubic-bezier(${ease.join(", ")})` })
    move.onfinish = () => {
      if (!quiet && click !== undefined) setRing({ n: click, p: target })
    }
    return () => move.cancel()
  }, [tx, ty, click, quiet, reduced])

  if (!to) return null
  return (
    <div data-slot="chat-cursor-layer" aria-hidden="true" className={cn("pointer-events-none absolute inset-0 z-layer-cursor", className)}>
      {ring && <ClickRipple key={ring.n} at={ring.p} />}
      <div ref={el} data-slot="chat-cursor" data-variant={quiet ? "quiet" : "working"} className="absolute left-0 top-0">
        <svg data-slot="chat-cursor-pointer" width="20" height="24" viewBox="0 0 20 24" className="fill-chat-cursor-fill stroke-chat-cursor-edge">
          <path d="M2 2v17.4l4.7-4.4 3.1 7.1 2.9-1.3-3.1-7 6.6-.4z" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        <span data-slot="chat-cursor-tag" className="absolute start-4 top-5 max-w-(--chat-tag-max) truncate rounded-control bg-chat-agent px-2 type-caption font-medium whitespace-nowrap text-chat-agent-ink shadow-1">
          {label ?? words.agent}
          {note ? <span data-slot="chat-cursor-note" className="font-normal"> · {note}</span> : null}
        </span>
      </div>
    </div>
  )
}
