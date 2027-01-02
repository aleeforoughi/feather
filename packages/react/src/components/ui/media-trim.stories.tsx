import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { MediaTrim, type MediaTrimProps } from "./media-trim"

function Interactive(props: MediaTrimProps) {
  const [selection, setSelection] = useState(props.selection)
  const [time, setTime] = useState(selection.start)
  return (
    <MediaTrim
      {...props}
      selection={selection}
      position={time}
      onSeek={setTime}
      onChange={(next) => {
        setSelection(next)
        setTime(next.start)
      }}
    />
  )
}

const meta = {
  title: "Molecules/MediaTrim",
  component: MediaTrim,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Select audio or video in seconds. Tap to seek, drag either end to trim, or move the selection. Arrows move one second. Shift and an arrow make a fine adjustment. Home and End jump to the limits.",
      },
    },
  },
  render: (args) => <Interactive {...args} />,
  args: {
    kind: "audio",
    duration: 120,
    selection: { start: 18, end: 84 },
    minimum: 4,
    position: 18,
    onSeek: () => {},
    peaks: Array.from(
      { length: 300 },
      (_, i) => 0.12 + 0.8 * Math.abs(Math.sin(i * 0.19) * Math.cos(i * 0.047))
    ),
  },
} satisfies Meta<typeof MediaTrim>
export default meta
type Story = StoryObj<typeof meta>
export const Audio: Story = {}
export const Video: Story = {
  args: {
    kind: "video",
    peaks: [],
    sections: [
      { start: 0, end: 38, label: "Opening", energy: 0.7 },
      { start: 38, end: 90, label: "Scene", energy: 0.3 },
      { start: 90, end: 120, label: "Ending", energy: 0.9 },
    ],
    markers: [23, 74],
  },
}
export const Disabled: Story = { args: { disabled: true } }
export const Loading: Story = { args: { peaks: undefined } }
export const Unavailable: Story = { args: { peaks: [] } }
