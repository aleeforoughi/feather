import type { Meta, StoryObj } from "@storybook/react-vite"
import { ArrowRight, Check, FileAudio, Languages, Music } from "lucide-react"
import { Button } from "../components/ui/button"
import { Icon } from "../components/ui/icon"
import { Input } from "../components/ui/input"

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

export const InputMethods: StoryObj<typeof meta> = {
  render: () => (
    <main data-feather-safe="" className="grid gap-4">
      <section
        data-feather-cursor="scroll"
        data-feather-guide="Scroll to continue"
        data-feather-guide-touch="Swipe up to continue"
        className="min-h-dvh"
      >
        <h1 className="type-heading-2">See how the controls respond</h1>
        <p className="type-body">Scroll or swipe up for the next section.</p>
        <Button variant="outline" data-feather-tilt="" aria-pressed="false">
          Tilt to move the light
        </Button>
      </section>
      <p className="type-body">
        Your browser controls sensor access. You can leave tilt off.
      </p>
    </main>
  ),
}
