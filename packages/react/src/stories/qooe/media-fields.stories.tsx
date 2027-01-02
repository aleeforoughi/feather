import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { MediaChoice, MediaPrompt } from "./media-fields"

const meta = {
  title: "Qooe/Media choices",
  component: MediaChoice,
  parameters: { layout: "padded" },
} satisfies Meta
export default meta
type Story = StoryObj
function Panel({ video = false }: { video?: boolean }) {
  const [model, setModel] = useState("auto"),
    [ratio, setRatio] = useState("9:16"),
    [text, setText] = useState("")
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <MediaChoice
        label={video ? "Video model" : "Image model"}
        value={model}
        choose={setModel}
        options={[
          {
            value: "auto",
            label: "Example A",
            note: "Recommended for this request · 15 Qoins",
          },
          { value: "alternate", label: "Example B", note: "30 Qoins" },
        ]}
      />
      <MediaChoice
        label="Size"
        value={ratio}
        choose={setRatio}
        options={[
          { value: "9:16", label: "9:16 · Instagram Reels" },
          { value: "3:4", label: "3:4 · Instagram post" },
          { value: "16:9", label: "16:9 · YouTube wide" },
        ]}
      />
      <MediaPrompt
        label="Your prompt (optional)"
        placeholder="Add a detail to this plan"
        value={text}
        change={setText}
      />
    </div>
  )
}
export const Image: Story = { render: () => <Panel /> }
export const Video: Story = { render: () => <Panel video /> }
