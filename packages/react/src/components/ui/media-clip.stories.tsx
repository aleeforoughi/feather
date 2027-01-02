import { useRef, useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  MediaClip,
  type MediaClipPart,
  type MediaClipProps,
} from "./media-clip"

function Interactive(props: MediaClipProps) {
  const [selected, select] = useState(props.selected)
  const [clip, set] = useState({ start: 10, end: 76 })
  const drag = useRef<{
    part: MediaClipPart
    x: number
    scale: number
    origin: typeof clip
  } | null>(null)
  const { start, end } = clip
  return (
    <div className="relative h-16 rounded-card bg-surface-hover">
      <MediaClip
        {...props}
        selected={selected}
        onSelect={() => select(true)}
        style={{ left: start + "%", width: end - start + "%" }}
        edges={{
          start: { label: "Clip start", value: start, min: 0, max: end - 8 },
          end: { label: "Clip end", value: end, min: start + 8, max: 100 },
          onChange: (edge, value) => {
            select(true)
            set({ ...clip, [edge]: value })
          },
        }}
        onDragStart={(e, part) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          select(true)
          drag.current = {
            part,
            x: e.clientX,
            scale: (end - start) / e.currentTarget.parentElement!.clientWidth,
            origin: clip,
          }
        }}
        onDragMove={(e) => {
          if (!drag.current) return
          const { part, x, scale, origin } = drag.current
          const delta = Math.round((e.clientX - x) * scale)
          const shift = Math.min(
            100 - origin.end,
            Math.max(-origin.start, delta)
          )
          if (part === "move")
            set({ start: origin.start + shift, end: origin.end + shift })
          else if (part === "start")
            set({
              ...origin,
              start: Math.max(
                0,
                Math.min(origin.end - 8, origin.start + delta)
              ),
            })
          else
            set({
              ...origin,
              end: Math.max(
                origin.start + 8,
                Math.min(100, origin.end + delta)
              ),
            })
        }}
        onDragEnd={() => {
          drag.current = null
        }}
        onDragCancel={() => {
          if (drag.current) set(drag.current.origin)
          drag.current = null
        }}
      >
        <span className="flex size-full [&>span:first-child]:rounded-s-control [&>span:last-child]:rounded-e-control">
          {Array.from({ length: 8 }, (_, i) => (
            <span
              key={i}
              className={
                i % 2 ? "flex-1 bg-primary/25" : "flex-1 bg-primary/50"
              }
            />
          ))}
        </span>
      </MediaClip>
    </div>
  )
}

const meta = {
  title: "Molecules/MediaClip",
  component: MediaClip,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Place a clip on a timeline. Drag the strip to move, or resize from either edge. Tab to each handle, then use arrows to step and Home or End for the limits. The host supplies the thumbnail strip and editing rules.",
      },
    },
  },
  args: { label: "Clip 1", caption: "Clip 1", onSelect: () => {} },
  render: (args) => <Interactive {...args} />,
} satisfies Meta<typeof MediaClip>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Selected: Story = { args: { selected: true } }
export const Disabled: Story = { args: { disabled: true } }
