import type { Meta, StoryObj } from "@storybook/react-vite"
import { ArrowRight, Check, FileAudio, Languages, Music } from "lucide-react"
import { Button } from "./button"
import { Icon } from "./icon"
import { Input } from "./input"

const meta = {
  title: "Foundations/Accessible reflow",
  parameters: { layout: "fullscreen" },
} satisfies Meta
export default meta

const items = [
  {
    name: "Your song",
    icon: FileAudio,
    label: "Check the file name before you continue.",
  },
  {
    name: "Lyrics",
    icon: Languages,
    label: "راجع الكلمات قبل المتابعة",
    lang: "ar",
  },
  { name: "Timing", icon: Music, label: "Line up the words with the music." },
]
export const ResizeAndZoom: StoryObj<typeof meta> = {
  render: () => (
    <main data-feather-safe="" className="grid gap-4">
      <h1 className="type-heading-2">Review your song</h1>
      <div data-feather-flow="fill">
        {items.map(({ name, icon, label, lang }) => (
          <section
            key={name}
            className="grid gap-2 border border-line-secondary bg-card"
            data-feather-card=""
          >
            <h2 className="type-title">{name}</h2>
            <p data-feather-row="" className="type-body" lang={lang} dir="auto">
              <Icon icon={icon} aria-hidden="true" />
              <span data-feather-label-text="">{label}</span>
            </p>
          </section>
        ))}
      </div>
      <label className="grid gap-2 type-label">
        Name
        <Input defaultValue="Morning light" />
      </label>
      <div data-feather-flow="">
        <Button variant="outline" actionIcon={Check} className="control-wrap">
          Save for later
        </Button>
        <Button actionIcon={ArrowRight} className="control-wrap">
          Continue to the next step
        </Button>
      </div>
    </main>
  ),
}
