import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import {
  ArrowRight,
  Check,
  Ellipsis,
  FileAudio,
  Languages,
  Music,
  Smartphone,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu"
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

function ProjectOptions() {
  const [view, setView] = useState("Summary")
  return (
    <section className="grid" data-feather-atom-gap="relaxed" aria-labelledby="project-options">
      <h2 className="type-heading-2" id="project-options">
        Choose a view
      </h2>
      <p className="type-body">
        Hold the file and release to open its options. You can also tap the menu
        or focus it and press Shift + F10.
      </p>
      <div
        data-feather-card=""
        data-feather-hold=""
        className="grid gap-2 border border-line-secondary bg-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 data-feather-row="" className="type-title">
            <Icon icon={FileAudio} size={24} aria-hidden="true" />
            <span data-feather-label-text="">Morning light.wav</span>
          </h3>
          <DropdownMenu>
            <DropdownMenuTrigger
              data-feather-options=""
              render={<Button variant="outline" actionIcon={Ellipsis} />}
            >
              View options
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuRadioGroup value={view} onValueChange={setView}>
                <DropdownMenuRadioItem value="Summary">
                  Summary
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="Details">
                  Details
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="type-body" role="status">
          {view === "Summary"
            ? "Audio · 2 min 48 sec"
            : "WAV · Stereo · 48 kHz · 2 min 48 sec"}
        </p>
        <p className="type-label" data-feather-peek="">
          Choose Summary or Details.
        </p>
      </div>
    </section>
  )
}

export const InputMethods: StoryObj<typeof meta> = {
  render: () => (
    <main data-feather-safe="" className="grid gap-4">
      <section
        data-feather-cursor="scroll"
        data-feather-guide="Scroll to continue"
        data-feather-guide-touch="Swipe to continue"
        data-feather-gesture="swipe"
        className="grid min-h-dvh content-start justify-items-start"
        data-feather-atom-gap="relaxed"
      >
        <h1 className="type-heading-2">See how the controls respond</h1>
        <p className="type-body">
          Scroll, swipe or press Page Down to reach the file options.
        </p>
        <Button
          variant="outline"
          actionIcon={Smartphone}
          data-feather-tilt=""
          aria-pressed="false"
        >
          Tilt to move the light
        </Button>
        <p className="type-label">
          Tilt is optional. On a supported phone, allow motion to move the light
          in a theme with a gradient, such as Qooe.
        </p>
      </section>
      <ProjectOptions />
    </main>
  ),
}

export const AtomSpacing: StoryObj = {
  name: "Spacing between controls",
  render: () => (
    <main data-feather-balance="" className="p-4">
        <div className="grid" data-feather-proximity="section">
          <header className="grid" data-feather-atom-gap="regular">
          <h1 className="type-heading-2">Spacing between controls</h1>
        <p className="type-body">Choose a half step, one step, a step and a half or two steps. Keep separate controls apart even in a compact layout.</p>
        </header>
          <div className="grid" data-feather-proximity="panel">
          {(["tight", "regular", "relaxed", "wide"] as const).map((gap, index) => (
            <section key={gap} className="grid gap-2">
              <h2 className="type-title">{["Tight", "Regular", "Relaxed", "Wide"][index]}</h2>
              <div data-feather-atom-gap={gap} className="flex flex-wrap items-center">
                <Input aria-label={gap + " project name"} className="min-w-0 flex-1" defaultValue="First take" />
                <Button actionIcon={Check} variant="outline">Save</Button>
              </div>
            </section>
          ))}
      </div>
      </div>
    </main>
  ),
}
