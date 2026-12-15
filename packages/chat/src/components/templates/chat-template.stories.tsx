import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"
import { Check, FilePen, FileText, Palette, Rocket, Search } from "lucide-react"
import { ChatProvider } from "../../context"
import { useMotion, useTurn } from "../../hooks"
import { turnEvents, stageLabel } from "../../test/fixtures"
import { ChatTemplate, type ChatEntry } from "./chat-template"

const icons = { read: FileText, search: Search, edit: FilePen, check: Check }

const meta = {
  title: "Chat/Templates/ChatTemplate",
  component: ChatTemplate,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", docs: { description: { component: "The whole chat experience, built only from the parts above it. A product passes its data and handlers; words and pacing come from ChatProvider, every colour and size from the theme." } } },
  args: { messages: [], onSend: fn() },
  decorators: [(Story) => <div className="h-dvh min-h-96">{Story()}</div>],
} satisfies Meta<typeof ChatTemplate>

export default meta
type Story = StoryObj<typeof meta>

const threads = [{ id: "a", title: "Bakery landing page", at: Date.now() - 60000 }, { id: "b", title: "Spring menu", at: Date.now() - 86400000 }]

export const Empty: Story = {
  args: {
    threads,
    starters: [
      { label: "A landing page", send: "Make a landing page", hint: "For a shop, a launch, an event", icon: Rocket },
      { label: "A brand", send: "Make a brand", hint: "Colours, type and a logo", icon: Palette },
    ],
  },
}

/** A conversation that replays a whole turn: the caption, the stages, the answer and the suggestions. */
export const Demo: Story = {
  render: function Demo(args) {
    // With reduced motion the turn does not play: it is shown as it ends.
    const { reduced } = useMotion()
    const [step, setN] = React.useState(1)
    const n = reduced ? turnEvents.length : step
    React.useEffect(() => {
      if (n >= turnEvents.length) return
      const id = window.setTimeout(() => setN((x) => x + 1), 1200)
      return () => window.clearTimeout(id)
    }, [n])
    const turn = useTurn(turnEvents.slice(0, n))
    const messages: ChatEntry[] = [{ id: "1", from: "person", text: "Make me a landing page for my bakery." }]
    return <ChatTemplate {...args} threads={threads} activeThread="a" messages={messages} turn={turn} stageLabel={stageLabel} icons={icons} />
  },
}

/** The host's own words: another language, its own voice. */
export const OwnWords: Story = {
  render: (args) => (
    <ChatProvider words={{ empty: { title: "Was machen wir?", subtitle: "Sag es mit deinen Worten." }, composer: { placeholder: "Beschreibe, was du willst", send: "Senden" } }}>
      <ChatTemplate {...args} />
    </ChatProvider>
  ),
}
