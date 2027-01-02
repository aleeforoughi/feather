"use client"
import { useEffect, useRef, useState } from "react"
import { LoaderCircle, Pause, Play, RefreshCw } from "lucide-react"
import { Button } from "./button"
import { Icon } from "./icon"
import { MediaTrim, type MediaTrimProps } from "./media-trim"

export type AudioPlayerProps = Omit<
  MediaTrimProps,
  "kind" | "position" | "onSeek" | "formatTime"
> & {
  src: string
  formatTime?: (time: number, precise?: boolean) => string
  transportLabels?: {
    play?: string
    pause?: string
    retry?: string
    error?: string
    selected?: (length: number) => string
  }
}
const clock = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0")

/** Stream the original source without decoding a large file into the client. Remount on source changes. */
export function AudioPlayer({
  src,
  selection,
  duration: total,
  formatTime = clock,
  disabled,
  onChange,
  transportLabels: labels,
  ...trim
}: AudioPlayerProps) {
  const { start, end } = selection
  const audio = useRef<HTMLAudioElement>(null),
    [position, setPosition] = useState(start)
  const [playing, setPlaying] = useState(false),
    [loading, setLoading] = useState(false),
    [failed, setFailed] = useState(false)
  useEffect(() => {
    const el = audio.current
    if (!el) return
    // Coalesce seeks while the handles move. Playing still starts immediately at the edited offset.
    const seekTimer = window.setTimeout(() => {
      if (!el.paused) return
      if (el.readyState >= 1) el.currentTime = start
      setPosition(start)
    }, 100)
    // timeupdate alone can be a quarter second late. Keep a stop timer as well as foreground frame checks.
    let frame = 0,
      timer = 0
    const halt = () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
    const finish = () => {
      halt()
      el.pause()
      setPlaying(false)
      setLoading(false)
      el.currentTime = start
      setPosition(start)
    }
    const frameTick = () => {
      if (el.currentTime >= end) {
        finish()
        return
      }
      if (el.paused) return
      setPosition(el.currentTime)
      frame = requestAnimationFrame(frameTick)
    }
    const tick = () => {
      if (el.paused) return
      if (el.currentTime >= end) {
        finish()
        return
      }
      setPosition(el.currentTime)
      if (!el.paused) {
        window.clearTimeout(timer)
        timer = window.setTimeout(
          tick,
          Math.max(5, ((end - el.currentTime) * 1000) / el.playbackRate)
        )
      }
    }
    const play = () => {
      halt()
      tick()
      if (!el.paused) frame = requestAnimationFrame(frameTick)
    }
    el.addEventListener("playing", play)
    el.addEventListener("pause", halt)
    el.addEventListener("timeupdate", tick)
    el.addEventListener("ended", finish)
    return () => {
      window.clearTimeout(seekTimer)
      halt()
      el.removeEventListener("playing", play)
      el.removeEventListener("pause", halt)
      el.removeEventListener("timeupdate", tick)
      el.removeEventListener("ended", finish)
      el.pause()
    }
  }, [start, end])
  useEffect(() => {
    if (disabled) audio.current?.pause()
  }, [disabled])
  const toggle = () => {
    const el = audio.current
    if (!el) return
    if (!el.paused) {
      el.pause()
      return
    }
    el.closest('[role="log"],[data-media-group]')
      ?.querySelectorAll("audio")
      .forEach((a) => {
        if (a !== el) a.pause()
      })
    if (failed) {
      setFailed(false)
      el.load()
    }
    if (
      el.currentTime !== position ||
      el.currentTime < start ||
      el.currentTime >= end
    )
      el.currentTime = position >= start && position < end ? position : start
    setLoading(true)
    void el.play().catch((e) => {
      if (!el.isConnected) return
      setLoading(false)
      setPlaying(false)
      if (e?.name !== "AbortError") setFailed(true)
    })
  }
  const label = failed
    ? (labels?.retry ?? "Retry preview")
    : playing || loading
      ? (labels?.pause ?? "Pause preview")
      : (labels?.play ?? "Play preview")
  return (
    <div data-slot="media-player" className="flex flex-col gap-label" dir="ltr">
      <audio
        ref={audio}
        preload="metadata"
        src={src}
        onLoadedMetadata={(e) => {
          if (e.currentTarget.currentTime < start)
            e.currentTarget.currentTime = start
        }}
        onPlaying={() => {
          setLoading(false)
          setPlaying(true)
        }}
        onWaiting={(e) => {
          if (!e.currentTarget.paused) setLoading(true)
        }}
        onPause={() => {
          setLoading(false)
          setPlaying(false)
        }}
        onError={() => {
          setPlaying(false)
          setLoading(false)
          setFailed(true)
        }}
      />
      <div data-slot="media-transport" className="flex items-center gap-action">
        <Button
          type="button"
          size="icon"
          variant="secondary"
          className="shrink-0"
          aria-label={label}
          disabled={disabled}
          onClick={toggle}
        >
          <Icon
            icon={
              failed
                ? RefreshCw
                : loading
                  ? LoaderCircle
                  : playing
                    ? Pause
                    : Play
            }
            className={loading ? "animate-spin motion-reduce:animate-none" : ""}
            aria-hidden="true"
          />
        </Button>
        <div
          data-slot="media-time"
          className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-label type-body-sm text-fg-secondary tabular-nums"
        >
          <bdi>
            <span data-slot="media-current" className="text-fg-primary">
              {formatTime(Math.max(start, Math.min(end, position)))}
            </span>{" "}
            / {formatTime(total, true)}
          </bdi>
          {onChange && (
            <bdi>
              {labels?.selected?.(end - start) ??
                formatTime(end - start, true) + " selected"}
            </bdi>
          )}
        </div>
      </div>
      <MediaTrim
        {...trim}
        kind="audio"
        formatTime={formatTime}
        selection={selection}
        duration={total}
        position={position}
        disabled={disabled}
        onChange={onChange}
        onSeek={(t) => {
          const el = audio.current
          if (!el) return
          el.currentTime = t
          setPosition(t)
        }}
      />
      {failed && (
        <p
          data-slot="media-error"
          role="status"
          className="type-body-sm text-fg-secondary"
        >
          {labels?.error ?? "Preview unavailable. Tap retry to listen again."}
        </p>
      )}
    </div>
  )
}
