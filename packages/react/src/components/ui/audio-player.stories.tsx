import { useEffect, useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { AudioPlayer, type AudioPlayerProps } from "./audio-player"

// A locally generated test signal. Storybook never loads recordings from a network.
function fixture() {
  const frames = 16000 * 12,
    buffer = new ArrayBuffer(44 + frames * 2),
    v = new DataView(buffer)
  const ascii = (at: number, s: string) =>
    Array.from(s).forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  ascii(0, "RIFF")
  v.setUint32(4, buffer.byteLength - 8, true)
  ascii(8, "WAVEfmt ")
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, 16000, true)
  v.setUint32(28, 32000, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  ascii(36, "data")
  v.setUint32(40, frames * 2, true)
  const peaks = Array.from(
    { length: 240 },
    (_, i) => 0.1 + 0.8 * Math.abs(Math.sin(i * 0.17) * Math.cos(i * 0.048))
  )
  for (let i = 0; i < frames; i++)
    v.setInt16(
      44 + i * 2,
      Math.sin((2 * Math.PI * 220 * i) / 16000) *
        peaks[Math.floor(i / 800)] *
        900,
      true
    )
  return {
    src: URL.createObjectURL(new Blob([buffer], { type: "audio/wav" })),
    peaks,
  }
}

function Demo(props: AudioPlayerProps) {
  const [clip, setClip] = useState<ReturnType<typeof fixture>>()
  const [selection, setSelection] = useState(props.selection)
  useEffect(() => {
    const sample = fixture()
    const ready = window.setTimeout(() => setClip(sample), 0)
    return () => {
      window.clearTimeout(ready)
      URL.revokeObjectURL(sample.src)
    }
  }, [])
  return clip ? (
    <AudioPlayer
      {...props}
      {...clip}
      selection={selection}
      onChange={setSelection}
    />
  ) : null
}
const meta = {
  title: "Molecules/AudioPlayer",
  component: AudioPlayer,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Preview a recording and edit its selection. The source is unchanged. Each host supplies the audio and measured waveform.",
      },
    },
  },
  render: (args) => <Demo {...args} />,
  args: { src: "", duration: 12, minimum: 1, selection: { start: 2, end: 9 } },
} satisfies Meta<typeof AudioPlayer>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
