"use client"

import {
  memo,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react"
import {
  dragMedia,
  mediaLimits,
  moveMediaEdge,
  type MediaBounds,
  type MediaEdge,
  type MediaSelection,
} from "../../lib/media-selection"

export type {
  MediaBounds,
  MediaEdge,
  MediaSelection,
} from "../../lib/media-selection"

const percent = (n: number, duration: number) =>
  Math.min(100, Math.max(0, (n * 100) / duration)) + "%"
const stamp = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0")

/** Normalized samples only. Silence stays silent. Time, clipping and sample geometry are data. */
export const MediaWaveform = memo(function MediaWaveform({
  peaks,
}: {
  peaks: readonly number[]
}) {
  const ref = useRef<SVGSVGElement>(null)
  const [count, setCount] = useState(64)
  useEffect(() => {
    const el = ref.current!
    const observer = new ResizeObserver(([entry]) => {
      const pitch =
        parseFloat(
          getComputedStyle(el).getPropertyValue("--media-bar-pitch")
        ) || 4
      setCount(Math.max(1, Math.round(entry.contentRect.width / pitch)))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const n = Math.min(peaks.length, count)
  const bars = Array.from({ length: n }, (_, i) => {
    const first = Math.floor((i * peaks.length) / n),
      last = Math.floor(((i + 1) * peaks.length) / n)
    let sum = 0
    for (let j = first; j < last; j++) sum += peaks[j] * peaks[j]
    return 2 + 50 * Math.min(1, Math.sqrt(sum / (last - first)))
  })
  return (
    <svg
      ref={ref}
      data-slot="media-waveform"
      viewBox={"0 0 " + Math.max(n, 1) * 4 + " 60"}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {bars.map((height, i) => (
        <rect
          key={i}
          x={4 * i + 0.6}
          y={30 - height / 2}
          width={2.8}
          height={height}
          rx={1.4}
          fill="currentColor"
        />
      ))}
    </svg>
  )
})

type Drag = {
  id: number
  edge: MediaEdge | "draw"
  anchor: number
  origin: MediaSelection
  x: number
  latest?: MediaSelection
}
export type MediaTrimProps = MediaBounds & {
  kind: "audio" | "video"
  selection: MediaSelection
  position: number
  peaks?: readonly number[]
  disabled?: boolean
  onSeek: (time: number) => void
  onChange?: (selection: MediaSelection) => void
  onCommit?: (selection: MediaSelection) => void
  onCancel?: () => void
  /** Optional product-specific snapping, for example to a beat or a cut. */
  snap?: (
    next: MediaSelection,
    edge: MediaEdge | "draw",
    origin: MediaSelection
  ) => MediaSelection
  formatTime?: (time: number) => string
  labels?: Partial<
    Record<MediaEdge | "seek" | "hint" | "loading" | "unavailable", string>
  >
  markers?: readonly number[]
  sections?: readonly {
    start: number
    end: number
    label: string
    energy?: number
  }[]
  /** Product-owned source frames. Pass actual imagery only. */
  children?: ReactNode
}

export function MediaTrim(props: MediaTrimProps) {
  const {
    kind,
    selection,
    position,
    peaks,
    disabled = false,
    onSeek,
    onChange,
    onCommit,
    onCancel,
    formatTime = stamp,
    duration,
    minimum = 0,
    maximum = duration,
    step = 0.1,
    labels,
    markers,
    sections,
    children,
  } = props
  const track = useRef<HTMLDivElement>(null),
    drag = useRef<Drag | null>(null)
  const hint = useId()
  if (!(
    duration > 0 &&
    Number.isFinite(duration) &&
    step > 0 &&
    minimum >= 0 &&
    minimum <= duration &&
    maximum >= minimum
  ))
    return null
  const { start: a, end: b } = selection
  const startOffset = percent(a, duration),
    endOffset = percent(duration - b, duration)
  const bounds = { duration, minimum, maximum, step }
  const time = (x: number) => {
    const r = track.current!.getBoundingClientRect()
    return ((x - r.left) * duration) / Math.max(1, r.width)
  }
  const seek = (t: number) => onSeek(Math.min(b, Math.max(a, t)))
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !e.isPrimary || e.button !== 0 || drag.current) return
    const anchor = time(e.clientX)
    const handle = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-handle]"
    )?.dataset.handle
    const edge =
      handle === "start" || handle === "end"
        ? handle
        : anchor < a || anchor > b || (a === 0 && b === duration)
          ? "draw"
          : "move"
    drag.current = {
      id: e.pointerId,
      edge,
      anchor,
      origin: selection,
      x: e.clientX,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (
      !d ||
      d.id !== e.pointerId ||
      disabled ||
      (!d.latest && Math.abs(e.clientX - d.x) < 3)
    )
      return
    if (!onChange) {
      seek(time(e.clientX))
      return
    }
    const next = dragMedia(d.origin, d.edge, d.anchor, time(e.clientX), bounds)
    d.latest = props.snap?.(next, d.edge, d.origin) ?? next
    onChange(d.latest)
  }
  const end = (e: PointerEvent<HTMLDivElement>, cancel = false) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (cancel || disabled) {
      if (d.latest) {
        onChange?.(d.origin)
        onCancel?.()
      }
      return
    }
    if (d.latest) {
      onCommit?.(d.latest)
      return
    }
    if (!onChange || d.edge === "move" || d.edge === "draw")
      seek(time(e.clientX))
  }
  const slider = (side: MediaEdge) => {
    const [min, max] = mediaLimits(selection, side, bounds),
      value = side === "end" ? b : a
    return {
      role: "slider",
      tabIndex: disabled ? -1 : 0,
      "aria-disabled": disabled,
      "data-handle": side,
      "aria-label":
        labels?.[side] ??
        (side === "move"
          ? "Move selection"
          : side === "start"
            ? "Selection start"
            : "Selection end"),
      "aria-describedby": hint,
      "aria-valuemin": min,
      "aria-valuemax": max,
      "aria-valuenow": value,
      "aria-valuetext":
        side === "move"
          ? formatTime(a) + " – " + formatTime(b)
          : formatTime(value),
      onKeyDown: (e: KeyboardEvent) => {
        if (disabled || !onChange) return
        const delta = e.shiftKey ? step : Math.max(1, step)
        const keys: Record<string, number> = {
          ArrowLeft: value - delta,
          ArrowDown: value - delta,
          ArrowRight: value + delta,
          ArrowUp: value + delta,
          Home: min,
          End: max,
        }
        if (!Object.hasOwn(keys, e.key)) return
        e.preventDefault()
        const next = moveMediaEdge(selection, side, keys[e.key], bounds)
        onChange(next)
        onCommit?.(next)
      },
    }
  }
  return (
    <div data-slot="media-trim" data-variant={kind} dir="ltr">
      <div
        data-slot="media-rail"
        className="relative field-shell"
      >
        <div
          ref={track}
          data-slot="media-track"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={(e) => end(e)}
          onPointerCancel={(e) => end(e, true)}
          onLostPointerCapture={(e) => end(e, true)}
        >
          {children}
          {sections?.map((s, i) => (
            <span
              data-slot="media-section"
              key={i}
              title={s.label}
              style={{
                insetInlineStart: percent(s.start, duration),
                insetInlineEnd: percent(duration - s.end, duration),
                opacity: 0.12 + 0.4 * (s.energy ?? 0.3),
              }}
            />
          ))}
          {peaks?.length ? (
            <>
              <span data-slot="media-muted">
                <MediaWaveform peaks={peaks} />
              </span>
              <span
                data-slot="media-ink"
                style={{
                  clipPath: "inset(0 " + endOffset + " 0 " + startOffset + ")",
                }}
              >
                <MediaWaveform peaks={peaks} />
              </span>
            </>
          ) : (
            !children &&
            !sections?.length && (
              <span data-slot="media-empty" className="type-caption">
                {peaks
                  ? (labels?.unavailable ?? "Waveform unavailable")
                  : (labels?.loading ?? "Loading waveform…")}
              </span>
            )
          )}
          {onChange && (
            <>
              <span
                {...slider("move")}
                data-slot="media-selection"
                style={{
                  insetInlineStart: startOffset,
                  insetInlineEnd: endOffset,
                }}
              />
              {(["start", "end"] as const).map((side) => (
                <span
                  key={side}
                  {...slider(side)}
                  data-slot="media-handle"
                  style={
                    side === "start"
                      ? { insetInlineStart: startOffset }
                      : { insetInlineEnd: endOffset }
                  }
                >
                  <span />
                </span>
              ))}
            </>
          )}
          {markers?.map((t, i) => (
            <span
              key={i}
              aria-hidden="true"
              data-slot="media-marker"
              style={{ insetInlineStart: percent(t, duration) }}
            />
          ))}
          <span
            aria-hidden="true"
            data-slot="media-playhead"
            style={{ insetInlineStart: percent(position, duration) }}
          />
        </div>
        {/* The track and playhead already show this value. The rail owns the
            keyboard focus ring so a second visible slider never shifts the page. */}
        <input
          type="range"
          data-slot="media-seek"
          aria-label={labels?.seek ?? "Preview position"}
          aria-valuetext={formatTime(position)}
          min={a}
          max={b}
          step="any"
          value={Math.max(a, Math.min(b, position))}
          onChange={(e) => seek(e.currentTarget.valueAsNumber)}
          disabled={disabled}
          className="sr-only focus-none"
        />
      </div>
      {onChange && (
        <p
          data-slot="media-hint"
          id={hint}
          className="type-tip text-fg-tertiary"
        >
          {labels?.hint ??
            "Drag the ends to trim. Slide the middle to move it."}
        </p>
      )}
    </div>
  )
}
