"use client"

import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
} from "react"
import { cn } from "../../lib/cn"

export type MediaClipPart = "start" | "move" | "end"
export type MediaClipEdge = {
  label: string
  value: number
  min: number
  max: number
  valueText?: string
}
export type MediaClipProps = {
  label: string
  caption?: ReactNode
  /** Timeline coordinates are physical, increasing left to right, including in RTL. */
  style?: Pick<CSSProperties, "left" | "width">
  selected?: boolean
  disabled?: boolean
  /** Decorative thumbnails, positioned relative to the full clip. */
  children?: ReactNode
  onSelect: () => void
  /** Handle values share the caller's units, such as seconds or frames. */
  edges?: {
    start: MediaClipEdge
    end: MediaClipEdge
    step?: number
    onChange: (edge: "start" | "end", value: number) => void
  }
  onDragStart?: (event: PointerEvent<HTMLElement>, part: MediaClipPart) => void
  onDragMove?: (event: PointerEvent<HTMLElement>) => void
  onDragEnd?: (event: PointerEvent<HTMLElement>) => void
  onDragCancel?: (event: PointerEvent<HTMLElement>) => void
}

export function MediaClip({
  label,
  caption,
  style,
  selected = false,
  disabled = false,
  children,
  edges,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
}: MediaClipProps) {
  const pointer = (part: MediaClipPart) =>
    disabled || !onDragStart
      ? {}
      : {
          onPointerDown(event: PointerEvent<HTMLElement>) {
            if (event.isPrimary && event.button === 0) onDragStart(event, part)
          },
          onPointerMove: onDragMove,
          onPointerUp: onDragEnd,
          onPointerCancel: onDragCancel,
        }
  function key(event: KeyboardEvent, edge: "start" | "end") {
    if (!edges || disabled || event.altKey || event.ctrlKey || event.metaKey)
      return
    const { min, max, value } = edges[edge]
    const step = edges.step ?? 1
    const next =
      event.key === "Home"
        ? min
        : event.key === "End"
          ? max
          : event.key === "ArrowLeft" || event.key === "ArrowDown"
            ? value - step
            : event.key === "ArrowRight" || event.key === "ArrowUp"
              ? value + step
              : null
    if (next === null) return
    event.preventDefault()
    event.stopPropagation()
    edges.onChange(edge, Math.max(min, Math.min(max, next)))
  }
  return (
    <div
      data-slot="media-clip"
      dir="ltr"
      style={style}
      className={cn(
        "absolute inset-y-0 overflow-hidden rounded-control bg-surface-subtle select-none",
        selected && "z-10",
        disabled && "opacity-disabled"
      )}
    >
      <button
        type="button"
        data-clip=""
        data-slot="media-clip-body"
        aria-label={label}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onSelect}
        {...pointer("move")}
        className={cn(
          "absolute inset-0 button-motion overflow-hidden rounded-control text-start focus-control focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          onDragStart &&
            !disabled &&
            "cursor-grab touch-none active:cursor-grabbing"
        )}
      >
        <span
          data-slot="media-clip-strip"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-control"
        >
          {children}
        </span>
        {caption && (
          <span
            aria-hidden="true"
            data-slot="media-clip-caption"
            className="pointer-events-none absolute inset-x-(--radius-xs) bottom-(--radius-xs) truncate rounded-xs bg-surface-base/90 p-2 type-caption text-fg-primary"
          >
            {caption}
          </span>
        )}
      </button>
      {edges &&
        (["start", "end"] as const).map((edge) => {
          const { label, value, valueText, min, max } = edges[edge]
          return (
            <span
              key={edge}
              role="slider"
              data-slot="media-clip-handle"
              data-edge={edge}
              tabIndex={disabled ? -1 : 0}
              aria-disabled={disabled}
              aria-label={label}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={value}
              aria-valuetext={valueText}
              onKeyDown={(event) => key(event, edge)}
              {...pointer(edge)}
              className={cn(
                "absolute inset-y-0 flex w-6 max-w-1/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                edge === "start" ? "start-0" : "end-0 justify-end",
                !disabled && "cursor-col-resize touch-none"
              )}
            >
              <span
                data-slot="media-clip-grip"
                aria-hidden="true"
                className={cn(
                  "pointer-events-none w-2",
                  edge === "start" ? "rounded-s-control" : "rounded-e-control",
                  selected && "bg-primary"
                )}
              />
            </span>
          )
        })}
      <span
        data-slot="media-clip-ring"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[inherit] ring-inset",
          selected ? "ring-2 ring-primary" : "ring-1 ring-line-primary"
        )}
      />
    </div>
  )
}
